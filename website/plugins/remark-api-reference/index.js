// @ts-check
/*
	Remark plugin that makes the TypeDoc-generated API reference pages easier
	to scan: signature blocks with badges, Deprecated warnings under the
	signature, compact Returns/Default Value/Inherited from sections, and type
	expressions merged into one chip. Ported from the Advanced Charts docs
	(CL-3029) and adapted to typedoc-plugin-markdown v4. Only the generated
	Markdown is rewritten, at build time. Styles: src/css/custom.css.

	Unrecognized Markdown is left untouched. CI runs the unit tests
	(`pnpm test:plugins`) and, after the website build, checks the real
	generated pages (`pnpm check:api-reference`), so a TypeDoc upgrade that
	changes the Markdown fails there. Visual check on a local build:

	1. Badges and Deprecated warning: MouseEventParams (hoveredSeries).
	2. Optional badge on methods: ISeriesPrimitiveBase.
	3. No Returns for bare `void`: IChartApi#remove. One-line Returns:
	   functions/createChart.
	4. One-line Default Value and Inherited from: TimeScaleOptions.
	5. The hand-written `api/index.md` overview is not changed.
*/

/**
 * Minimal mdast/MDX node shape, covering the fields this plugin reads.
 *
 * @typedef {object} MdastNode
 * @property {string} type
 * @property {string} [name]
 * @property {number} [depth]
 * @property {string} [value]
 * @property {MdastNode[]} [children]
 * @property {any[]} [attributes]
 * @property {Record<string, unknown>} [data]
 */

/** @typedef {'danger' | 'info' | 'neutral'} BadgeVariant */

const API_PAGE_PATTERN = /[\\/](?:docs|versioned_docs[\\/][^\\/]+)[\\/]api[\\/]/;
const SINGLE_MEMBER_PAGE_PATTERN = /[\\/]api[\\/](?:functions|type-aliases|variables)[\\/]/;
const OVERVIEW_PAGE_PATTERN = /[\\/]api[\\/]index\.mdx?$/;

/** Reflection flags that TypeDoc renders as inline code in front of the member name. */
const FLAG_MARKERS = new Set(['optional', 'readonly', 'const', 'abstract', 'static', 'protected', 'private']);

/** @type {Record<string, BadgeVariant>} */
const FLAG_BADGE_VARIANTS = { optional: 'info' };

/** Sections that read better as one labelled line when they hold a single paragraph. */
const INLINE_SECTIONS = new Set(['Default Value', 'Inherited from', 'Overrides', 'Implementation of']);

/**
 * Headings TypeDoc emits inside a member. Any other heading of depth 3 or less
 * starts a new member, so it ends the scope of the current signature.
 */
const STRUCTURAL_HEADINGS = new Set([
	'Default Value', 'Inherited from', 'Overrides', 'Implementation of',
	'Parameters', 'Type parameters', 'Returns', 'Type declaration', 'Deprecated',
	'Example', 'Examples', 'See', 'Remarks', 'Throws',
]);

/**
 * Sections that are h4 inside a member but h2 on function, type alias and
 * variable pages. On interface pages an h2 Type parameters is a group like Properties.
 */
const MEMBER_SECTION_HEADINGS = new Set([
	'Parameters', 'Type parameters', 'Returns', 'Example', 'Examples', 'See', 'Remarks', 'Throws',
]);

const UNINFORMATIVE_RETURN_TYPES = new Set(['void', 'Promise<void>']);

/** Words that may appear as plain text inside a rendered type expression. */
const TYPE_KEYWORDS = new Set([
	'readonly', 'keyof', 'typeof', 'extends', 'infer', 'new', 'asserts', 'is', 'in', 'out',
	'null', 'undefined', 'true', 'false', 'void', 'never', 'unknown', 'any',
	'object', 'string', 'number', 'boolean', 'symbol', 'bigint',
]);

/**
 * @param {string} name
 * @param {string} className
 * @param {MdastNode[]} children
 * @param {boolean} [inline]
 * @returns {MdastNode}
 */
function element(name, className, children, inline = false) {
	return {
		type: inline ? 'mdxJsxTextElement' : 'mdxJsxFlowElement',
		name,
		attributes: [{ type: 'mdxJsxAttribute', name: 'className', value: className }],
		children,
	};
}

/**
 * @param {MdastNode} node
 * @returns {string | undefined}
 */
function headingText(node) {
	if (node.type !== 'heading' || node.children?.length !== 1 || node.children[0].type !== 'text') {
		return undefined;
	}
	return node.children[0].value;
}

/**
 * @param {MdastNode} node
 * @returns {boolean}
 */
function startsNewMember(node) {
	if (node.type === 'thematicBreak') {
		return true;
	}
	const text = headingText(node);
	return node.type === 'heading' && (node.depth ?? 0) <= 3 && (text === undefined || !STRUCTURAL_HEADINGS.has(text));
}

/**
 * Returns the paragraph of a signature blockquote: `> **name**…`, optionally
 * preceded by flags such as `` `optional` ``.
 *
 * @param {MdastNode} node
 * @returns {MdastNode | undefined}
 */
function signatureParagraph(node) {
	if (node.type !== 'blockquote' || node.children?.length !== 1) {
		return undefined;
	}
	const paragraph = node.children[0];
	if (paragraph.type !== 'paragraph') {
		return undefined;
	}
	const firstContent = paragraph.children?.find(
		child => !(child.type === 'inlineCode' && FLAG_MARKERS.has(child.value ?? '')) &&
			!(child.type === 'text' && child.value?.trim() === '')
	);
	return firstContent?.type === 'strong' ? paragraph : undefined;
}

/**
 * Removes the leading flag markers from a signature and returns them.
 *
 * @param {MdastNode} paragraph
 * @returns {string[]}
 */
function extractLeadingFlags(paragraph) {
	const children = paragraph.children ?? [];
	/** @type {string[]} */
	const flags = [];
	while (children.length > 0) {
		const first = children[0];
		if (first.type === 'text' && first.value?.trim() === '') {
			children.shift();
		} else if (first.type === 'inlineCode' && FLAG_MARKERS.has(first.value ?? '')) {
			flags.push(first.value ?? '');
			children.shift();
		} else {
			break;
		}
	}
	return flags;
}

/**
 * @param {{ label: string, variant: BadgeVariant }[]} badges
 * @returns {MdastNode}
 */
function badgesElement(badges) {
	return element('div', 'api-signature-badges', [{
		type: 'paragraph',
		children: badges.map(badge => element('span', `api-badge api-badge-${badge.variant}`, [{ type: 'text', value: badge.label }], true)),
	}]);
}

/**
 * @param {MdastNode[]} content
 * @returns {MdastNode}
 */
function deprecationAdmonition(content) {
	return {
		type: 'containerDirective',
		name: 'warning',
		children: [
			{ type: 'paragraph', data: { directiveLabel: true }, children: [{ type: 'text', value: 'Deprecated' }] },
			...content,
		],
	};
}

/**
 * Text of a paragraph with inline code and links flattened, e.g. `Promise<void>`.
 *
 * @param {MdastNode} paragraph
 * @returns {string}
 */
function flattenedText(paragraph) {
	return (paragraph.children ?? [])
		.map(child => child.value ?? (child.children ? flattenedText(child) : ''))
		.join('')
		.trim();
}

/**
 * Whether a text node can be part of a type expression: type punctuation,
 * whitespace and type-level keywords only. Prose fails this check.
 *
 * @param {string} text
 * @returns {boolean}
 */
function isTypeConnector(text) {
	if (!/^[\sA-Za-z<>[\](),|&:?.=]*$/.test(text)) {
		return false;
	}
	return text.split(/[^A-Za-z]+/).filter(word => word.length > 0).every(word => TYPE_KEYWORDS.has(word));
}

/**
 * typedoc-plugin-markdown renders compound types as fragments, alternating
 * code chips with plain-text brackets: `DeepPartial` <`TimeChartOptions`>.
 * Rebuilds such a run of inline nodes as one `span.api-type`, styled as a
 * single code chip. Linked types stay links. Returns the nodes unchanged if
 * they contain anything other than code, links and type punctuation.
 *
 * @param {MdastNode[]} nodes
 * @returns {MdastNode[]}
 */
function mergeTypeFragments(nodes) {
	const isTypeContent = nodes.length > 0 && nodes.every(child =>
		child.type === 'inlineCode' ||
		child.type === 'link' ||
		(child.type === 'text' && isTypeConnector(child.value ?? ''))
	);
	if (!isTypeContent) {
		return nodes;
	}

	/** @type {MdastNode[]} */
	const parts = [];
	let textRun = '';
	const flushText = () => {
		if (textRun.length > 0) {
			parts.push({ type: 'text', value: textRun });
			textRun = '';
		}
	};
	nodes.forEach((child, index) => {
		if (child.type === 'link') {
			flushText();
			parts.push(child);
			return;
		}
		let value = child.value ?? '';
		if (index === 0) {
			value = value.trimStart();
		}
		if (index === nodes.length - 1) {
			value = value.trimEnd();
		}
		textRun += value;
	});
	flushText();

	return [element('span', 'api-type', tightenGenerics(parts), true)];
}

/**
 * Removes the leading `• ` of a parameter line. Returns false for other nodes.
 *
 * @param {MdastNode} node
 * @returns {boolean}
 */
function stripBullet(node) {
	const children = node.children ?? [];
	const first = children[0];
	if (node.type !== 'paragraph' || first?.type !== 'text' || !first.value?.startsWith('• ') || children[1]?.type !== 'strong') {
		return false;
	}
	first.value = first.value.slice(2);
	if (first.value === '') {
		children.shift();
	}
	return true;
}

/**
 * TypeDoc puts a space before some `<`: `DeepPartial <Options>`. It also lets
 * the line break between the name and its type arguments.
 *
 * @param {MdastNode[]} nodes
 * @returns {MdastNode[]}
 */
function tightenGenerics(nodes) {
	for (const node of nodes) {
		if (node.type === 'text' && node.value !== undefined) {
			node.value = node.value.replace(/\s+</g, '<');
		}
	}
	return nodes;
}

/**
 * `• **name**: type` and `• **T** *extends* …` lines of Parameters and Type
 * parameters sections. Drops the bullet and merges the type after the colon.
 *
 * @param {MdastNode} node
 * @returns {MdastNode | undefined}
 */
function tidyParameter(node) {
	if (!stripBullet(node)) {
		return undefined;
	}
	const children = node.children ?? [];
	const nameIndex = children.findIndex(child => child.type === 'strong');
	const separator = children[nameIndex + 1];
	const constraint = children[nameIndex + 2];
	if (separator?.type !== 'text') {
		return element('div', 'api-param', [node]);
	}
	if (separator.value?.trim() === '' && constraint?.type === 'emphasis' && flattenedText(constraint) === 'extends') {
		// `• **T** *extends* Type = Default`: the keyword stays outside the chip.
		node.children = [...children.slice(0, nameIndex + 3), { type: 'text', value: ' ' }, ...typeWithDefault(children.slice(nameIndex + 3))];
	} else if (separator.value?.startsWith(' = ')) {
		const defaultNodes = [{ type: 'text', value: separator.value.slice(3) }, ...children.slice(nameIndex + 2)];
		node.children = [...children.slice(0, nameIndex + 1), { type: 'text', value: ' = ' }, ...typeWithDefault(defaultNodes)];
	} else if (separator.value?.startsWith(':')) {
		const typeNodes = [{ type: 'text', value: separator.value.slice(1).trimStart() }, ...children.slice(nameIndex + 2)];
		node.children = [...children.slice(0, nameIndex + 1), { type: 'text', value: ': ' }, ...typeWithDefault(typeNodes)];
	}
	return element('div', 'api-param', [node]);
}

/**
 * Drops whitespace-only text nodes at both ends. Those between two nodes stay:
 * they separate `keyof` from the type that follows it.
 *
 * @param {MdastNode[]} nodes
 * @returns {MdastNode[]}
 */
function trimBlankEdges(nodes) {
	const isBlank = (/** @type {MdastNode | undefined} */ node) => node?.type === 'text' && node.value?.trim() === '';
	let start = 0;
	let end = nodes.length;
	while (start < end && isBlank(nodes[start])) {
		start++;
	}
	while (end > start && isBlank(nodes[end - 1])) {
		end--;
	}
	return nodes.slice(start, end);
}

/**
 * Merges a type expression into a chip, with a `= Default` part as a second
 * chip: `Type = Default` rather than one chip holding both.
 *
 * @param {MdastNode[]} nodes
 * @returns {MdastNode[]}
 */
function typeWithDefault(nodes) {
	const splitIndex = nodes.findIndex(child => child.type === 'text' && child.value?.includes(' = '));
	if (splitIndex === -1) {
		return mergeTypeFragments(trimBlankEdges(nodes));
	}
	const text = nodes[splitIndex].value ?? '';
	const at = text.indexOf(' = ');
	const typeNodes = [...nodes.slice(0, splitIndex), { type: 'text', value: text.slice(0, at) }];
	const defaultNodes = [{ type: 'text', value: text.slice(at + 3) }, ...nodes.slice(splitIndex + 1)];
	return [...typeWithDefault(typeNodes), { type: 'text', value: ' = ' }, ...typeWithDefault(defaultNodes)];
}

/**
 * Nodes after a section heading, up to the next heading or member separator.
 *
 * @param {MdastNode[]} nodes
 * @param {number} headingIndex
 * @returns {MdastNode[]}
 */
function sectionContent(nodes, headingIndex) {
	const content = [];
	for (let index = headingIndex + 1; index < nodes.length; index++) {
		const node = nodes[index];
		if (node.type === 'heading' || node.type === 'thematicBreak') {
			break;
		}
		content.push(node);
	}
	return content;
}

/**
 * @param {MdastNode} paragraph
 * @returns {MdastNode}
 */
function signatureBlock(paragraph) {
	const flags = extractLeadingFlags(paragraph);
	tightenGenerics(paragraph.children ?? []);
	const block = element('div', 'api-signature', [paragraph]);
	if (flags.length > 0) {
		block.children?.unshift(badgesElement(flags.map(flag => ({
			label: flag,
			variant: FLAG_BADGE_VARIANTS[flag] ?? 'neutral',
		}))));
	}
	return block;
}

/**
 * Drops a bare `void` Returns section, and joins a one-paragraph description
 * to the type line: `IChartApi — An interface to the created chart`.
 *
 * @param {MdastNode} heading
 * @param {MdastNode[]} content
 * @returns {MdastNode[]}
 */
function tidyReturns(heading, content) {
	const [typeLine, description] = content;
	if (typeLine?.type !== 'paragraph') {
		return [heading, ...content];
	}
	if (description === undefined && UNINFORMATIVE_RETURN_TYPES.has(flattenedText(typeLine))) {
		return [];
	}
	typeLine.children = mergeTypeFragments(typeLine.children ?? []);
	// A longer description reads better as its own paragraphs.
	if (description?.type !== 'paragraph' || content.length > 2) {
		return [heading, ...content];
	}
	typeLine.children.push({ type: 'text', value: ' — ' }, ...(description.children ?? []));
	return [heading, typeLine];
}

/**
 * Turns a one-paragraph section into a single labelled line.
 *
 * @param {string} label
 * @param {MdastNode[]} content
 * @returns {MdastNode[] | undefined}
 */
function inlineSection(label, content) {
	if (!INLINE_SECTIONS.has(label) || content.length !== 1 || content[0].type !== 'paragraph') {
		return undefined;
	}
	// `Base . member` in Inherited from/Overrides becomes one `Base.member` chip.
	const value = mergeTypeFragments((content[0].children ?? []).map(child =>
		(child.type === 'text' && child.value === ' . ' ? { type: 'text', value: '.' } : child)
	));
	const labelElement = element('span', 'api-meta-label', [{ type: 'text', value: label }], true);
	return [element('div', 'api-meta', [{ type: 'paragraph', children: [labelElement, ...value] }])];
}

/**
 * Function, type alias and variable pages put Parameters, Returns, Example… at h2:
 * gives them a class so they are styled like the h4 of interface members.
 * Type declaration stays big: it has h3 members under it.
 *
 * @param {MdastNode} node
 */
function markSectionHeading(node) {
	const heading = headingText(node);
	if (node.depth === 2 && heading !== undefined && MEMBER_SECTION_HEADINGS.has(heading)) {
		node.data = { ...node.data, hProperties: { className: 'api-section-heading' } };
	}
}

/**
 * @param {MdastNode[]} nodes
 * @param {boolean} singleMemberPage Function, type alias or variable page.
 * @returns {MdastNode[]}
 */
function transform(nodes, singleMemberPage) {
	/** @type {MdastNode[]} */
	const result = [];
	/** The signature of the current member, which a Deprecated section refers to. */
	/** @type {MdastNode | undefined} */
	let signature;

	for (let index = 0; index < nodes.length; index++) {
		const node = nodes[index];
		if (startsNewMember(node)) {
			signature = undefined;
		}

		const paragraph = signatureParagraph(node);
		if (paragraph !== undefined) {
			signature = signatureBlock(paragraph);
			result.push(signature);
			continue;
		}

		const heading = headingText(node);
		if (singleMemberPage) {
			markSectionHeading(node);
		}
		if (heading === undefined) {
			result.push(tidyParameter(node) ?? node);
			continue;
		}

		const content = sectionContent(nodes, index);
		if (heading === 'Deprecated') {
			const admonition = deprecationAdmonition(content);
			if (signature === undefined) {
				result.push(admonition);
			} else {
				markDeprecated(signature);
				result.splice(result.indexOf(signature) + 1, 0, admonition);
			}
		} else if (heading === 'Returns') {
			result.push(...tidyReturns(node, content));
		} else {
			const replacement = inlineSection(heading, content);
			if (replacement === undefined) {
				// Not a section this plugin rewrites: its content goes through the loop as usual.
				result.push(node);
				continue;
			}
			result.push(...replacement);
		}
		index += content.length;
	}

	return result;
}

/**
 * @param {MdastNode} signature
 */
function markDeprecated(signature) {
	const className = signature.attributes?.find(attribute => attribute.name === 'className');
	if (className !== undefined) {
		className.value = `${className.value} api-signature-deprecated`;
	}
	const children = signature.children ?? [];
	const badges = badgesElement([{ label: 'deprecated', variant: 'danger' }]);
	const existingRow = children
		.find(child => child.attributes?.some(attribute => attribute.value === 'api-signature-badges'))
		?.children?.[0].children;
	if (existingRow === undefined) {
		children.unshift(badges);
	} else {
		existingRow.unshift(...(badges.children?.[0].children ?? []));
	}
}

/**
 * @param {{ history: string[] }} file
 * @returns {boolean}
 */
function isApiReferencePage(file) {
	return file.history.some(filePath => API_PAGE_PATTERN.test(filePath) && !OVERVIEW_PAGE_PATTERN.test(filePath));
}

export function remarkApiReference() {
	/**
	 * @param {MdastNode} tree
	 * @param {{ history: string[] }} file
	 */
	return (tree, file) => {
		if (!isApiReferencePage(file)) {
			return;
		}
		// Hidden marker that scopes the API-only CSS in custom.css.
		const marker = element('div', 'api-reference-page', []);
		marker.attributes?.push({ type: 'mdxJsxAttribute', name: 'hidden', value: null });
		const singleMemberPage = file.history.some(filePath => SINGLE_MEMBER_PAGE_PATTERN.test(filePath));
		const children = transform(tree.children ?? [], singleMemberPage);
		const frontMatterCount = children[0]?.type === 'yaml' ? 1 : 0;
		children.splice(frontMatterCount, 0, marker);
		tree.children = children;
	};
}
