// Unit tests for the API reference remark plugin. Run: pnpm --filter lightweight-charts-website test:plugins
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { fromMarkdown } from 'mdast-util-from-markdown';
import { mdxFromMarkdown } from 'mdast-util-mdx';
import { mdxjs } from 'micromark-extension-mdxjs';

import { remarkApiReference } from './index.js';

const INTERFACE_PAGE = '/site/docs/api/interfaces/Example.md';

/**
 * Parses Markdown the way typedoc-plugin-markdown writes it and runs the plugin on it.
 *
 * @param {string} markdown
 * @param {string} [filePath]
 * @returns {any}
 */
function run(markdown, filePath = INTERFACE_PAGE) {
	const tree = parse(markdown);
	remarkApiReference()(tree, { history: [filePath] });
	return tree;
}

/** @param {string} markdown */
function parse(markdown) {
	const tree = /** @type {any} */ (fromMarkdown(markdown, { extensions: [mdxjs()], mdastExtensions: [mdxFromMarkdown()] }));
	stripPositions(tree);
	return tree;
}

/** @param {any} node */
function stripPositions(node) {
	delete node.position;
	(node.children ?? []).forEach(stripPositions);
}

/**
 * @param {any} node
 * @returns {string | undefined}
 */
function classOf(node) {
	return node.attributes?.find((/** @type {any} */ attribute) => attribute.name === 'className')?.value;
}

/**
 * Nodes whose class list contains `className`, in document order.
 *
 * @param {any} node
 * @param {string} className
 * @returns {any[]}
 */
function findByClass(node, className) {
	const own = classOf(node)?.split(' ').includes(className) ? [node] : [];
	return [...own, ...(node.children ?? []).flatMap((/** @type {any} */ child) => findByClass(child, className))];
}

/**
 * @param {any} node
 * @returns {string}
 */
function text(node) {
	return node.value ?? (node.children ?? []).map(text).join('');
}

describe('remarkApiReference', () => {
	describe('page selection', () => {
		it('leaves pages outside the API reference unchanged', () => {
			const markdown = '> **name**: `string`\n\n#### Returns\n\n`void`\n';
			assert.deepEqual(run(markdown, '/site/docs/intro.md'), parse(markdown));
		});

		it('leaves the API overview page unchanged', () => {
			const markdown = '> **name**: `string`\n';
			assert.deepEqual(run(markdown, '/site/docs/api/index.md'), parse(markdown));
		});

		it('rewrites pages of a versioned API reference', () => {
			const tree = run('> **name**: `string`\n', '/site/versioned_docs/version-5.0/api/interfaces/Example.md');
			assert.equal(findByClass(tree, 'api-signature').length, 1);
		});

		it('inserts the hidden page marker after the front matter', () => {
			const tree = parse('Text.\n');
			tree.children.unshift({ type: 'yaml', value: 'title: Example' });
			remarkApiReference()(tree, { history: [INTERFACE_PAGE] });
			assert.equal(tree.children[0].type, 'yaml');
			assert.equal(classOf(tree.children[1]), 'api-reference-page');
			assert.ok(tree.children[1].attributes.some((/** @type {any} */ attribute) => attribute.name === 'hidden'));
		});
	});

	describe('signatures', () => {
		it('turns leading flags into badges', () => {
			const tree = run('> `optional` `readonly` **name**: `string`\n');
			const [signature] = findByClass(tree, 'api-signature');
			const badges = findByClass(signature, 'api-badge');
			assert.deepEqual(badges.map(text), ['optional', 'readonly']);
			assert.equal(classOf(badges[0]), 'api-badge api-badge-info');
			assert.equal(classOf(badges[1]), 'api-badge api-badge-neutral');
			assert.equal(text(signature.children.at(-1)), 'name: string');
		});

		it('removes the space TypeDoc puts before type arguments', () => {
			const tree = run('> **options**: [`DeepPartial`](/api/type-aliases/DeepPartial.md) \\<`Options`\\>\n');
			assert.equal(text(findByClass(tree, 'api-signature')[0]), 'options: DeepPartial<Options>');
		});
	});

	describe('Deprecated section', () => {
		it('marks the signature and moves the warning under it', () => {
			const tree = run([
				'### ~~oldName?~~',
				'> `optional` **oldName**: `string`',
				'Description.',
				'#### Deprecated',
				'Use newName instead.',
				'***',
			].join('\n\n'));
			const signatureIndex = tree.children.findIndex((/** @type {any} */ node) => classOf(node)?.includes('api-signature'));
			const signature = tree.children[signatureIndex];
			assert.equal(classOf(signature), 'api-signature api-signature-deprecated');
			assert.deepEqual(findByClass(signature, 'api-badge').map(text), ['deprecated', 'optional']);

			const warning = tree.children[signatureIndex + 1];
			assert.equal(warning.type, 'containerDirective');
			assert.equal(warning.name, 'warning');
			assert.equal(text(warning), 'DeprecatedUse newName instead.');
			assert.ok(!tree.children.some((/** @type {any} */ node) => node.type === 'heading' && text(node) === 'Deprecated'));
			assert.equal(tree.children.filter((/** @type {any} */ node) => text(node) === 'Use newName instead.').length, 0);
		});

		it('does not attach the warning to the signature of a previous member', () => {
			const tree = run([
				'### first',
				'> **first**: `string`',
				'***',
				'### second',
				'#### Deprecated',
				'Do not use.',
			].join('\n\n'));
			const [signature] = findByClass(tree, 'api-signature');
			assert.equal(classOf(signature), 'api-signature');
			assert.equal(tree.children.at(-1).type, 'containerDirective');
		});
	});

	describe('parameters', () => {
		it('merges a compound type into one chip', () => {
			const tree = run('#### Parameters\n\n• **options**: [`DeepPartial`](/api/type-aliases/DeepPartial.md) \\<`Options`\\>\n');
			const [parameter] = findByClass(tree, 'api-param');
			const chips = findByClass(parameter, 'api-type');
			assert.equal(chips.length, 1);
			assert.equal(text(chips[0]), 'DeepPartial<Options>');
			assert.equal(text(parameter), 'options: DeepPartial<Options>');
		});

		it('keeps the space between a type operator and its operand', () => {
			const tree = run('#### Parameters\n\n• **key**: `keyof` [`Options`](/api/interfaces/Options.md)\n');
			assert.equal(text(findByClass(tree, 'api-param')[0]), 'key: keyof Options');
		});

		it('puts a default value in its own chip', () => {
			const tree = run('#### Parameters\n\n• **size**: `number` = `10`\n');
			const [parameter] = findByClass(tree, 'api-param');
			assert.deepEqual(findByClass(parameter, 'api-type').map(text), ['number', '10']);
			assert.equal(text(parameter), 'size: number = 10');
		});

		it('handles a parameter that has only a default value', () => {
			const tree = run('#### Parameters\n\n• **size** = `10`\n');
			const [parameter] = findByClass(tree, 'api-param');
			assert.deepEqual(findByClass(parameter, 'api-type').map(text), ['10']);
			assert.equal(text(parameter), 'size = 10');
		});

		it('keeps extends outside the chip of a type parameter', () => {
			const tree = run('#### Type parameters\n\n• **T** *extends* `string` = `"Area"`\n');
			const [parameter] = findByClass(tree, 'api-param');
			assert.deepEqual(findByClass(parameter, 'api-type').map(text), ['string', '"Area"']);
			assert.equal(text(parameter), 'T extends string = "Area"');
		});

		it('drops the bullet of a parameter whose type is prose', () => {
			const tree = run('#### Parameters\n\n• **callback**: a function that runs later\n');
			assert.equal(text(findByClass(tree, 'api-param')[0]), 'callback: a function that runs later');
			assert.equal(findByClass(tree, 'api-type').length, 0);
		});
	});

	describe('Returns section', () => {
		it('drops a bare void', () => {
			const tree = run('> **remove**(): `void`\n\n#### Returns\n\n`void`\n');
			assert.ok(!tree.children.some((/** @type {any} */ node) => node.type === 'heading'));
		});

		it('keeps void when it has a description', () => {
			const tree = run('#### Returns\n\n`void`\n\nNothing useful.\n');
			assert.equal(text(tree.children.find((/** @type {any} */ node) => node.type === 'heading')), 'Returns');
			assert.equal(text(tree.children.at(-1)), 'void — Nothing useful.');
		});

		it('joins a one-paragraph description to the type', () => {
			const tree = run('#### Returns\n\n[`IChartApi`](/api/interfaces/IChartApi.md)\n\nAn interface to the created chart.\n');
			assert.equal(tree.children.length, 3);
			assert.equal(text(tree.children[2]), 'IChartApi — An interface to the created chart.');
		});

		it('keeps a longer description as separate paragraphs', () => {
			const tree = run('#### Returns\n\n`number`\n\nFirst paragraph.\n\nSecond paragraph.\n');
			assert.deepEqual(tree.children.slice(2).map(text), ['number', 'First paragraph.', 'Second paragraph.']);
		});
	});

	describe('one-line sections', () => {
		it('turns a one-paragraph Default Value into a labelled line', () => {
			const tree = run('#### Default Value\n\n`true`\n');
			const [meta] = findByClass(tree, 'api-meta');
			assert.equal(text(findByClass(meta, 'api-meta-label')[0]), 'Default Value');
			assert.equal(text(findByClass(meta, 'api-type')[0]), 'true');
			assert.ok(!tree.children.some((/** @type {any} */ node) => node.type === 'heading'));
		});

		it('joins Base . member in Inherited from into one chip', () => {
			const tree = run('#### Inherited from\n\n[`Base`](/api/interfaces/Base.md) . [`member`](/api/interfaces/Base.md#member)\n');
			assert.equal(text(findByClass(tree, 'api-type')[0]), 'Base.member');
		});

		it('leaves a section with several paragraphs as it is', () => {
			const markdown = '#### Default Value\n\nFirst.\n\nSecond.\n';
			const tree = run(markdown);
			assert.equal(findByClass(tree, 'api-meta').length, 0);
			assert.deepEqual(tree.children.slice(1).map(text), ['Default Value', 'First.', 'Second.']);
		});
	});

	describe('section headings', () => {
		for (const folder of ['functions', 'type-aliases', 'variables']) {
			it(`styles h2 member sections on ${folder} pages`, () => {
				const tree = run('## Parameters\n\nText.\n\n## Type declaration\n\nText.\n', `/site/docs/api/${folder}/example.md`);
				const [parameters, declaration] = tree.children.filter((/** @type {any} */ node) => node.type === 'heading');
				assert.equal(parameters.data?.hProperties?.className, 'api-section-heading');
				assert.equal(declaration.data?.hProperties, undefined);
			});
		}

		it('leaves h2 headings of interface pages alone', () => {
			const tree = run('## Type parameters\n\nText.\n');
			assert.equal(tree.children[1].data?.hProperties, undefined);
		});
	});
});
