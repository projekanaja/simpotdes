'use client';

/**
 * Client component for page size selector
 */
export function PageSizeSelector({ limit }: { limit: number }) {
  return (
    <select 
      className="rounded-lg border border-gray-300 px-2 py-1 text-sm text-gray-700"
      defaultValue={limit}
      onChange={(e) => {
        const url = new URL(window.location.href);
        url.searchParams.set('limit', e.target.value);
        url.searchParams.set('page', '1');
        window.location.href = url.toString();
      }}
    >
      <option value="10">10</option>
      <option value="20">20</option>
      <option value="50">50</option>
      <option value="100">100</option>
    </select>
  );
}
