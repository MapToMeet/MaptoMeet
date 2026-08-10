import { useState } from "react";

function SearchQuery() {

  const [query, setQuery] = useState("");

  const handleSearch = () => {
    console.log(query);
  };

  return (
      <div>
      <input
        type="text"
        placeholder="Ask anything..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button onClick={handleSearch}>Search</button>
      <p>{query}</p>
      </div>
  );
}

export default SearchQuery;
