// Plain GET form so search works without JavaScript.
export function FoodSearchForm({
  defaultValue = "",
  category,
  budget,
}: {
  defaultValue?: string;
  category?: string;
  budget?: number;
}) {
  return (
    <form action="/foods" method="get" role="search" className="search-bar">
      <label htmlFor="food-q" className="sr-only">
        Search for a dish
      </label>
      <input
        id="food-q"
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder='Search a dish, e.g. "pho" or "bún chả"'
        autoComplete="off"
        maxLength={80}
      />
      {category ? <input type="hidden" name="category" value={category} /> : null}
      {budget ? <input type="hidden" name="budget" value={budget} /> : null}
      <button type="submit" className="btn btn-primary">
        Search
      </button>
    </form>
  );
}
