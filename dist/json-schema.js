/** Checks what tool arguments usually get wrong: shapes and allowed values. */
export function checkJsonSchema(schema, value) {
    const problems = [];
    walk(schema, value, [], schema, problems);
    return problems;
}
function walk(schema, value, path, root, out) {
    if (schema === undefined || schema === true)
        return;
    if (schema === false) {
        out.push({ path, message: "not allowed" });
        return;
    }
    if (typeof schema.$ref === "string")
        walk(resolve(schema.$ref, root), value, path, root, out);
    const types = schema.type === undefined ? undefined : [schema.type].flat().concat(schema.nullable === true ? ["null"] : []);
    if (types && !types.some((type) => matchesType(type, value))) {
        out.push({ path, message: `expected ${types.join(" or ")}`, ...allowed(schema) });
        return;
    }
    if (Array.isArray(schema.enum) && !schema.enum.some((item) => equal(item, value))) {
        out.push({ path, message: `expected one of ${JSON.stringify(schema.enum)}`, enum: schema.enum });
        return;
    }
    if ("const" in schema && !equal(schema.const, value)) {
        out.push({ path, message: `expected ${JSON.stringify(schema.const)}`, enum: [schema.const] });
        return;
    }
    for (const branch of (schema.allOf ?? []))
        walk(branch, value, path, root, out);
    const options = (schema.anyOf ?? schema.oneOf);
    if (options)
        union(options, value, path, root, out);
    if (Array.isArray(value))
        walkArray(schema, value, path, root, out);
    else if (typeof value === "object" && value !== null)
        walkObject(schema, value, path, root, out);
}
/** When the closest branch fails deeper down, report those failures, since they can be fixed. */
function union(options, value, path, root, out) {
    const results = options.map((option) => {
        const found = [];
        walk(option, value, path, root, found);
        return found;
    });
    if (results.some((found) => found.length === 0))
        return;
    const closest = results.reduce((best, found) => (found.length < best.length ? found : best));
    if (closest.every((item) => item.path.length > path.length)) {
        out.push(...closest);
        return;
    }
    const values = results.flatMap((found) => found.flatMap((item) => (item.path.length === path.length ? (item.enum ?? []) : [])));
    out.push({ path, message: "matches none of the allowed shapes", ...(values.length > 0 ? { enum: values } : {}) });
}
function walkObject(schema, value, path, root, out) {
    const properties = (schema.properties ?? {});
    const patterns = Object.entries((schema.patternProperties ?? {})).map(([source, item]) => ({ regex: compile(source), item }));
    for (const key of (schema.required ?? [])) {
        if (!Object.hasOwn(value, key) || value[key] === undefined)
            out.push({ path: [...path, key], message: "required" });
    }
    for (const [key, item] of Object.entries(value)) {
        const known = Object.hasOwn(properties, key);
        if (known)
            walk(properties[key], item, [...path, key], root, out);
        // A pattern JavaScript can't read might allow this key, so it counts as a match but checks nothing.
        const matching = patterns.filter(({ regex }) => !regex || regex.test(key));
        for (const match of matching)
            if (match.regex)
                walk(match.item, item, [...path, key], root, out);
        if (!known && matching.length === 0 && schema.additionalProperties !== undefined)
            walk(schema.additionalProperties, item, [...path, key], root, out);
    }
}
function walkArray(schema, value, path, root, out) {
    const prefix = (schema.prefixItems ?? []);
    value.forEach((item, i) => walk(prefix[i] ?? schema.items, item, [...path, i], root, out));
}
function allowed(schema) {
    if (Array.isArray(schema.enum))
        return { enum: schema.enum };
    return "const" in schema ? { enum: [schema.const] } : {};
}
function resolve(ref, root) {
    if (!ref.startsWith("#"))
        return true;
    // A pointer in a URL fragment is percent-encoded: "#/definitions/Page%3CUser%3E".
    const parts = decode(ref.slice(2)).split("/").filter(Boolean);
    return parts.reduce((node, part) => node?.[part.replaceAll("~1", "/").replaceAll("~0", "~")], root);
}
function compile(source) {
    try {
        return new RegExp(source);
    }
    catch {
        return undefined;
    }
}
function decode(text) {
    try {
        return decodeURIComponent(text);
    }
    catch {
        return text;
    }
}
function matchesType(type, value) {
    switch (type) {
        case "string":
        case "boolean":
            return typeof value === type;
        case "number":
            return typeof value === "number" && Number.isFinite(value);
        case "integer":
            return Number.isInteger(value);
        case "null":
            return value === null;
        case "array":
            return Array.isArray(value);
        case "object":
            return typeof value === "object" && value !== null && !Array.isArray(value);
        default:
            return true;
    }
}
function equal(a, b) {
    return a === b || JSON.stringify(a) === JSON.stringify(b);
}
