"use client";
export default function DatePicker({
  day,
  id,
  min,
}: {
  day: string;
  id?: number;
  min?: string;
}) {
  return (
    <form method="get" className="flex items-center gap-2">
      {id && <input type="hidden" name="id" value={id} />}
      <label className="grow min-w-0">
        Data
        <input
          name="day"
          type="date"
          defaultValue={day}
          min={min}
          max="2099-12-31"
          required
        />
      </label>
      <button className="mt-6">Consultar</button>
    </form>
  );
}
