export interface ReadoutItem {
  label: string;
  value: string | number;
}

interface ReadoutStripProps {
  items: ReadoutItem[];
  className?: string;
  ariaLabel?: string;
}

/** 首页与列表页共用的统计读数条，保持同一套组件语言。 */
export function ReadoutStrip({ items, className, ariaLabel }: ReadoutStripProps) {
  return (
    <dl className={`ff-readout-strip${className ? ` ${className}` : ''}`} aria-label={ariaLabel}>
      {items.map((item) => (
        <div className="ff-readout" key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
