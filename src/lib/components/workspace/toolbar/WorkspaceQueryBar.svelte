<script>
  let {
    strings,
    compact = false,
    searchQuery = $bindable(""),
    dateFrom = $bindable(""),
    dateTo = $bindable(""),
  } = $props();

  function clearDateFilters() {
    dateFrom = "";
    dateTo = "";
  }

  const hasDateFilter = $derived(dateFrom || dateTo);
</script>

<div class="query-bar" class:compact>
  <input type="text" class="search" placeholder={strings.searchHint} bind:value={searchQuery} />
  <div class="date-filters" class:has-filter={hasDateFilter}>
    <label class="date-label" title={strings.searchDateFrom || "From"}>
      <span class="date-label-text">{strings.searchDateFrom || "From"}</span>
      <input
        type="date"
        class="date-input"
        bind:value={dateFrom}
        max={dateTo || undefined}
      />
    </label>
    <label class="date-label" title={strings.searchDateTo || "To"}>
      <span class="date-label-text">{strings.searchDateTo || "To"}</span>
      <input
        type="date"
        class="date-input"
        bind:value={dateTo}
        min={dateFrom || undefined}
      />
    </label>
    {#if hasDateFilter}
      <button
        type="button"
        class="clear-date-btn"
        onclick={clearDateFilters}
        title={strings.clearDateFilter || "Clear date filter"}
      >
        ✕
      </button>
    {/if}
  </div>
</div>

<style>
  .query-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
    align-items: center;
  }

  .query-bar.compact {
    gap: 6px;
  }

  .search {
    border: 1px solid var(--ws-border-soft, #d6e0ee);
    border-radius: 12px;
    background: var(--ws-card-bg, #fff);
    color: var(--ws-text, #1f2937);
    font-size: 14px;
    padding: 9px 10px;
    outline: none;
    min-width: 0;
    flex: 1 1 100%;
  }

  .query-bar.compact .search {
    min-height: 38px;
    padding: 8px 10px;
  }

  .date-filters {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    padding: 6px 10px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--ws-btn-bg, #fbfdff) 90%, transparent);
    border: 1px solid var(--ws-border-soft, #d9e2ef);
  }

  .date-filters.has-filter {
    background: color-mix(in srgb, var(--ws-accent, #1d4ed8) 8%, #fbfdff);
    border-color: color-mix(in srgb, var(--ws-accent, #1d4ed8) 30%, #d9e2ef);
  }

  .date-label {
    display: flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
  }

  .date-label-text {
    font-size: 11px;
    color: var(--ws-muted, #64748b);
    font-weight: 600;
    white-space: nowrap;
  }

  .date-input {
    border: 1px solid var(--ws-border-soft, #d9e2ef);
    border-radius: 6px;
    background: var(--ws-card-bg, #fff);
    color: var(--ws-text, #334155);
    padding: 4px 6px;
    font-size: 12px;
    outline: none;
    cursor: pointer;
    transition: border-color 0.14s ease;
  }

  .date-input:hover {
    border-color: var(--ws-border-hover, #c6d5e8);
  }

  .date-input:focus {
    border-color: var(--ws-border-active, #94a3b8);
  }

  .clear-date-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--ws-muted, #64748b);
    font-size: 12px;
    cursor: pointer;
    transition: all 0.14s ease;
  }

  .clear-date-btn:hover {
    background: color-mix(in srgb, var(--ws-accent, #1d4ed8) 12%, #fff);
    color: var(--ws-accent, #1d4ed8);
  }

  @container (max-width: 320px) {
    .date-filters {
      width: 100%;
      justify-content: space-between;
    }
  }
</style>
