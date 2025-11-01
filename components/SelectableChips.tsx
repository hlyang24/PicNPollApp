"use client";

type SelectableChipsProps = {
  items: string[];
  selected: Set<string>;
  onToggle: (item: string) => void;
};

export default function SelectableChips({ items, selected, onToggle }: SelectableChipsProps) {
  if (items.length === 0) return null;
  
  const parseItemDisplay = (item: string) => {
    // Check if item has price format "Name - $XX"
    const priceMatch = item.match(/^(.+?)\s*-\s*(\$\d+)$/);
    if (priceMatch) {
      return {
        name: priceMatch[1].trim(),
        price: priceMatch[2]
      };
    }
    return { name: item, price: null };
  };
  
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => {
        const isSelected = selected.has(item);
        const { name, price } = parseItemDisplay(item);
        
        return (
          <button
            key={item}
            type="button"
            onClick={() => onToggle(item)}
            className={
              "px-3 py-2 rounded-lg text-sm border transition flex items-center gap-2 " +
              (isSelected
                ? "bg-black text-white border-black"
                : "bg-white text-zinc-800 border-zinc-300 hover:bg-zinc-100")
            }
            aria-pressed={isSelected}
          >
            <span className="font-medium">{name}</span>
            {price && (
              <span className={
                "text-xs px-1.5 py-0.5 rounded " +
                (isSelected 
                  ? "bg-white/20 text-white" 
                  : "bg-zinc-100 text-zinc-600")
              }>
                {price}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}


