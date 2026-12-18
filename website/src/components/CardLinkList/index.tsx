import clsx from 'clsx';
import React from 'react';

import { default as CardLink, type CardHeadingLevel, type CardLinkItem } from '../CardLink';

interface Props {
	className: string;
	items: CardLinkItem[];
	frontPage?: boolean;
	headingLevel?: CardHeadingLevel;
}

export default function DocCardList({ items, className, frontPage = false, headingLevel = 2 }: Props): React.JSX.Element {
	return (
     <section className={clsx('row', className)}>
       {items.map((item: CardLinkItem, index: number) => (
         <article key={index} className="col col--6 margin-bottom--lg">
           <CardLink item={item} frontPage={frontPage} headingLevel={headingLevel}/>
         </article>
       ))}
     </section>
	);
}

