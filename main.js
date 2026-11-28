

// GET: load data from the backend
async function loadItems() {
  const res = await fetch('/api/health');
  const items = await res.json();

  console.log(items)
}

loadItems();