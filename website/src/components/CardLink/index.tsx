import Link from '@docusaurus/Link';
import clsx from 'clsx';
import React, { type ReactNode } from 'react';

import styles from './styles.module.css';

function CardContainer({
	href,
	children,
}: {
	href: string;
	children: ReactNode;
}): React.JSX.Element {
	return (
		<Link
			href={href}
			className={clsx('card padding--lg', styles.cardContainer)}
		>
			{children}
		</Link>
	);
}

function CardLayout({
	href,
	icon,
	title,
	description,
	image,
	wrapDescription = false,
	headingLevel = 2,
}: {
	href: string;
	title: string;
	description?: string;
	image?: ReactNode;
	icon?: ReactNode;
	wrapDescription: boolean;
	headingLevel?: CardHeadingLevel;
}): React.JSX.Element {
	const isTitleSingleWord = title.trim().split(/\s+/).length === 1;
	const Heading = `h${headingLevel}` as const;
	return (
		<CardContainer href={href}>
			{image && <div className={clsx(styles.cardImage)}>{image}</div>}
			<div className={clsx(styles.cardDetails, wrapDescription && styles.centerDetails)}>
				<Heading className={clsx(wrapDescription && styles.noBottomMargin, 'text--truncate', styles.cardTitle, isTitleSingleWord && styles.cardTitleSingleWord)} title={title}>
					{icon} {title}
				</Heading>
				{description && (
					<p
						className={clsx(wrapDescription ? styles.noWrap : 'text--truncate', styles.cardDescription)}
						title={description}
					>
						{description}
					</p>
				)}
			</div>
		</CardContainer>
	);
}

// Lets cards sit under the page's own section headings instead of beside them.
export type CardHeadingLevel = 2 | 3 | 4;

export interface CardLinkItem {
	href: string;
	title: string;
	icon?: string;
	image?: ReactNode;
	description?: string;
}

export default function CardLink({
	item,
	frontPage = false,
	headingLevel = 2,
}: {
	item: CardLinkItem;
	frontPage: boolean;
	headingLevel?: CardHeadingLevel;
}): React.JSX.Element {
	return (
		<CardLayout
			href={item.href}
			icon={item.icon}
			title={item.title}
			description={item.description}
			image={item.image}
			wrapDescription={frontPage}
			headingLevel={headingLevel}
		/>
	);
}
