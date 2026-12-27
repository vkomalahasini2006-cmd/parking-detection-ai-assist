export default function DetectionStage({ src, slots = [], activeSlotId = "", onSelectSlot, onError, fitImage = false }) {
  const marked = slots.filter((slot) => slot.box);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-line bg-void ${
        fitImage ? "mx-auto w-fit max-w-full" : "min-h-[300px] lg:min-h-[420px]"
      }`}
    >
      <img
        src={src}
        alt="Parking aisle loaded into computer vision inspector"
        referrerPolicy="no-referrer"
        className={
          fitImage
            ? "block h-auto max-h-[75vh] w-auto max-w-full"
            : "h-full min-h-[300px] w-full object-cover lg:absolute lg:inset-0 lg:min-h-0"
        }
        onError={onError}
      />
      {marked.map((slot) => {
        const isOccupied = slot.status === "Occupied";
        const isSelected = activeSlotId === slot.id;
        return (
          <button
            key={slot.id}
            type="button"
            onClick={() => onSelectSlot?.(isSelected ? "" : slot.id)}
            className={`absolute rounded-md border-2 text-left transition duration-150 ${
              isOccupied
                ? isSelected
                  ? "border-violet-mist bg-violet/30"
                  : "border-violet bg-violet/15 hover:bg-violet/25"
                : isSelected
                  ? "border-[#6EE7B7] bg-[#34D399]/25"
                  : "border-[#34D399] bg-[#34D399]/10 hover:bg-[#34D399]/20"
            }`}
            style={slot.box}
            aria-label={`${slot.id} ${slot.status}`}
          >
            {(!fitImage || isSelected) && (
            <span
              className={`absolute -top-6 left-0 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] font-medium shadow-soft ${
                isOccupied ? "bg-violet text-[#0A0D18]" : "bg-[#34D399] text-[#052319]"
              }`}
            >
              {slot.id} · {slot.confidence}%
            </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
