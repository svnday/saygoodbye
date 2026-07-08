"use client";

type HandwritingFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

export function HandwritingField({ value, onChange }: HandwritingFieldProps) {
  const characters = Array.from(value);

  return (
    <div className="relative min-h-[320px] w-full overflow-hidden rounded-lg border border-black/10 bg-white paper-lines shadow-sm">
      <div
        className="handwriting-display pointer-events-none min-h-[320px] whitespace-pre-wrap px-6 py-5 text-[1.45rem] leading-9 text-stone-900"
        aria-hidden="true"
      >
        {characters.length === 0 ? (
          <span className="text-stone-400">Start here...</span>
        ) : (
          characters.map((character, index) => (
            <span
              className="inline-block animate-ink"
              key={`${character}-${index}`}
              style={{ animationDelay: `${Math.min(index * 8, 260)}ms` }}
            >
              {character === " " ? "\u00a0" : character}
            </span>
          ))
        )}
      </div>
      <textarea
        aria-label="Write your letter"
        className="absolute inset-0 min-h-[320px] w-full resize-none bg-transparent px-6 py-5 text-[1.45rem] leading-9 text-transparent caret-stone-900 outline-none"
        maxLength={4000}
        onChange={(event) => onChange(event.target.value)}
        spellCheck
        value={value}
      />
    </div>
  );
}
