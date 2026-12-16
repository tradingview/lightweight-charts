import { useActiveVersion, useDocsVersion } from '@docusaurus/plugin-content-docs/client';
import React from 'react';

import { type CardLinkItem } from '../CardLink';
import CardLinkList from '../CardLinkList';

interface Props {
	className?: string;
	items: CardLinkItem[];
}

// Hrefs are relative to the API root so one overview page works in every docs version.
export default function ApiCardLinkList({ items, className = '' }: Props): React.JSX.Element {
	const { pluginId } = useDocsVersion();
	const version = useActiveVersion(pluginId);
	if (version === undefined) {
		throw new Error('ApiCardLinkList can only be used on a docs page');
	}
	const apiRoot = `${version.path.replace(/\/$/, '')}/api/`;
	return (
		<CardLinkList
			className={className}
			headingLevel={3}
			items={items.map((item: CardLinkItem) => ({ ...item, href: apiRoot + item.href }))}
		/>
	);
}
