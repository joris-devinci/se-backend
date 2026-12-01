import { useEffect, useState } from 'react';
import ShoeCard from '../components/ShoeCard';
import { productsApi } from '../api/products';
import { readProducts } from '../data/backend';

export default function BrowseShoes() {
  const [catalog, setCatalog] = useState({ status: 'loading', shoes: [], error: '' });
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All shoes');
  const [brand, setBrand] = useState('All brands');
  const [sort, setSort] = useState('default');
  const [selections, setSelections] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    setCatalog({ status: 'loading', shoes: [], error: '' });
    productsApi.list({ signal: controller.signal }).then(readProducts).then(shoes => {
      if (!controller.signal.aborted) setCatalog({ status: 'ready', shoes, error: '' });
    }).catch(error => {
      if (!controller.signal.aborted) setCatalog({ status: 'error', shoes: [], error: error.message });
    });
    return () => controller.abort();
  }, [reload]);
  const { shoes } = catalog;
  const categories = ['All shoes', ...new Set(shoes.map(shoe => shoe.category).filter(Boolean))];
  const brands = [...new Set(shoes.map(shoe => shoe.brand))];
  const search = query.trim().toLowerCase();
  const visibleShoes = shoes.filter(shoe => (category === 'All shoes' || shoe.category === category)
    && (brand === 'All brands' || shoe.brand === brand)
    && [shoe.name, shoe.brand, shoe.category || '', ...shoe.colors].some(value => value.toLowerCase().includes(search)));
  if (sort === 'price-asc') visibleShoes.sort((a, b) => a.price - b.price);
  if (sort === 'price-desc') visibleShoes.sort((a, b) => b.price - a.price);
  if (sort === 'name') visibleShoes.sort((a, b) => a.name.localeCompare(b.name));
  const hasFilters = search || category !== 'All shoes' || brand !== 'All brands';
  function clearFilters() { setQuery(''); setCategory('All shoes'); setBrand('All brands'); }
  return (
    <section className="collection catalog-page" aria-labelledby="collection-title">
      <div className="collection-heading d-flex flex-wrap align-items-end justify-content-between gap-3">
        <h1 id="collection-title">Browse shoes<span className="heading-dot">.</span></h1>
        <div className="search-wrap">
          <label htmlFor="shoe-search" className="visually-hidden">Search shoes by name, brand, color or category</label>
          <input id="shoe-search" className="form-control" type="search" placeholder="Search shoes…" value={query} onChange={event => setQuery(event.target.value)} />
        </div>
      </div>
      {catalog.status === 'loading' && <p role="status">Loading shoes…</p>}
      {catalog.status === 'error' && <div className="alert alert-warning" role="alert">
        <h2 className="h5">Unable to load shoes</h2><p>{catalog.error}</p>
        <button className="btn btn-outline-dark" onClick={() => setReload(value => value + 1)}>Retry</button>
      </div>}
      {catalog.status === 'ready' && <>
        {categories.length > 1 && <div className="category-filters d-flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {categories.map(item => <button key={item} type="button" className={`btn category-button ${category === item ? 'selected' : ''}`}
            aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
        </div>}
        <div className="catalog-toolbar d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3">
            <button className="clear-filters" type="button" onClick={() => setReload(value => value + 1)}>Refresh shoes</button>
            {hasFilters && <button className="clear-filters" type="button" onClick={clearFilters}>Clear filters</button>}
          </div>
          <div className="d-flex flex-wrap align-items-center gap-3">
            <label className="visually-hidden" htmlFor="brand-filter">Filter by brand</label>
            <select id="brand-filter" className="form-select catalog-select" value={brand} onChange={event => setBrand(event.target.value)}>
              <option>All brands</option>{brands.map(item => <option key={item}>{item}</option>)}
            </select>
            <label className="sort-label" htmlFor="shoe-sort">Sort by:</label>
            <select id="shoe-sort" className="form-select catalog-select" value={sort} onChange={event => setSort(event.target.value)}>
              <option value="default">Default</option><option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option><option value="name">Name: A–Z</option>
            </select>
          </div>
        </div>
        {visibleShoes.length ? <div className="row g-4">{visibleShoes.map(shoe => <div className="col-12 col-sm-6 col-lg-4" key={shoe.id}>
          <ShoeCard shoe={shoe} selection={selections[shoe.id]} onSelectionChange={changes => setSelections(current => ({
            ...current, [shoe.id]: { ...current[shoe.id], ...changes },
          }))} />
        </div>)}</div> : <div className="empty-state text-center">
          <h2>{shoes.length ? 'No matching shoes' : 'No shoes available'}</h2>
          <p>{shoes.length ? 'Try another search or clear your filters.' : 'Check back later for new shoes.'}</p>
          {hasFilters && <button className="btn hero-button" onClick={clearFilters}>Clear filters</button>}
        </div>}
      </>}
    </section>
  );
}
