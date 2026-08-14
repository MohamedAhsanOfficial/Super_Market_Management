import {PageRequest} from './page-request';
import {DataPage} from './data-page';

export interface SearchableOptionsConfig<T> {
  /**
   * 'server' pages through the API and searches there. Use it for anything that grows with the
   * business: employees, items, customers, suppliers.
   *
   * 'local' loads the list once and filters it in the browser. Use it for reference data such as
   * genders or statuses, where a round trip per keystroke would be wasteful.
   */
  mode?: 'server' | 'local';

  /** Options fetched per request in server mode. */
  pageSize?: number;

  /** Text a local search matches against. Defaults to the option's name. */
  labelOf?: (option: T) => string;

  /**
   * Below this many options a search box is more clutter than help, so it is hidden and the list
   * is simply shown in full. Server-mode lists always show it, since the browser cannot know how
   * many records exist.
   */
  minOptionsForSearch?: number;
}

/**
 * Backs a searchable dropdown.
 *
 * A form holds one of these per select instead of an eagerly loaded array. It keeps the options
 * currently on screen, the search term the user typed, and — in server mode — enough paging state
 * to append the next page when the panel is scrolled to the bottom.
 *
 * The selected option is remembered separately from the loaded page, because a user who searches
 * away from their own selection must not have it silently dropped from the form.
 */
export class SearchableOptions<T extends {id?: number}> {

  static readonly DEFAULT_PAGE_SIZE = 25;
  static readonly DEFAULT_MIN_OPTIONS_FOR_SEARCH = 8;

  options: T[] = [];
  loading = false;
  searchText = '';

  private readonly mode: 'server' | 'local';
  private readonly pageSize: number;
  private readonly labelOf: (option: T) => string;
  private readonly minOptionsForSearch: number;

  /** Every option, in local mode. Untouched by filtering so the term can be cleared. */
  private allOptions: T[] = [];
  private pageIndex = 0;
  private totalPages = 0;
  private selected: T = null;
  private requestId = 0;

  constructor(
    private loader: (pageRequest: PageRequest) => Promise<DataPage & {content: T[]}>,
    config: SearchableOptionsConfig<T> = {}
  ) {
    this.mode = config.mode || 'server';
    this.pageSize = config.pageSize || SearchableOptions.DEFAULT_PAGE_SIZE;
    this.labelOf = config.labelOf || ((option: any) => option && option.name ? option.name : '');
    this.minOptionsForSearch =
      config.minOptionsForSearch === undefined
        ? SearchableOptions.DEFAULT_MIN_OPTIONS_FOR_SEARCH
        : config.minOptionsForSearch;
  }

  /**
   * For endpoints that hand back a plain array rather than a page — supplier-restricted items,
   * for example. The list is already bounded, so it is loaded once and filtered in the browser.
   */
  static fromList<T extends {id?: number}>(
    loader: () => Promise<T[]>,
    config: SearchableOptionsConfig<T> = {}
  ): SearchableOptions<T> {
    return new SearchableOptions<T>(
      async () => {
        const content = await loader();
        return {content, totalPages: 1} as any;
      },
      {...config, mode: 'local'}
    );
  }

  get hasMore(): boolean {
    return this.mode === 'server' && this.pageIndex + 1 < this.totalPages;
  }

  get isEmpty(): boolean {
    return !this.loading && this.options.length === 0;
  }

  /** Local searches are instant, so callers can skip the debounce. */
  get isLocal(): boolean {
    return this.mode === 'local';
  }

  get showSearchBox(): boolean {
    if (this.mode === 'server') { return true; }
    return this.allOptions.length >= this.minOptionsForSearch;
  }

  /** First load. Call from ngOnInit. */
  async init(): Promise<void> {
    await this.fetch(0, false);
  }

  /** Applies a new search term. The caller is expected to debounce server-mode searches. */
  async search(text: string): Promise<void> {
    this.searchText = text === null ? '' : text;

    if (this.mode === 'local') {
      this.applyLocalFilter();
      return;
    }
    await this.fetch(0, false);
  }

  /** Appends the next page, if there is one. */
  async loadMore(): Promise<void> {
    if (this.loading || !this.hasMore) { return; }
    await this.fetch(this.pageIndex + 1, true);
  }

  /**
   * Keeps an already-selected option visible even when the current search or page does not
   * contain it. Update forms call this with the record being edited.
   */
  keepSelected(option: T): void {
    if (!option) { return; }
    this.selected = option;
    this.mergeSelected();
  }

  /** The full object behind an id, so callers can read price, qty and so on. */
  getById(id: number): T {
    if (id === null || id === undefined) { return null; }
    return this.options.find((option) => option.id === id)
      || this.allOptions.find((option) => option.id === id)
      || null;
  }

  /** Remembers the picked object so it survives the next search. */
  select(id: number): T {
    const option = this.getById(id);
    if (option) { this.selected = option; }
    return option;
  }

  private async fetch(pageIndex: number, append: boolean): Promise<void> {
    const currentRequest = ++this.requestId;
    this.loading = true;

    const pageRequest = new PageRequest();
    if (this.mode === 'server') {
      pageRequest.pageIndex = pageIndex;
      pageRequest.pageSize = this.pageSize;
      if (this.searchText.trim() !== ''){
        pageRequest.addSearchCriteria('searchText', this.searchText);
      }
    }

    try {
      const dataPage = await this.loader(pageRequest);

      // A slower earlier request must not overwrite the results of a later keystroke.
      if (currentRequest !== this.requestId) { return; }

      this.pageIndex = pageIndex;
      this.totalPages = dataPage.totalPages;

      if (this.mode === 'local') {
        this.allOptions = dataPage.content;
        this.applyLocalFilter();
      } else {
        this.options = append ? this.options.concat(dataPage.content) : dataPage.content;
      }
      this.mergeSelected();
    } finally {
      if (currentRequest === this.requestId) { this.loading = false; }
    }
  }

  private applyLocalFilter(): void {
    const term = this.searchText.trim().toLowerCase();
    this.options = term === ''
      ? this.allOptions.slice()
      : this.allOptions.filter((option) => this.labelOf(option).toLowerCase().includes(term));
    this.mergeSelected();
  }

  private mergeSelected(): void {
    if (!this.selected) { return; }
    const alreadyListed = this.options.some((option) => option.id === this.selected.id);
    if (!alreadyListed) { this.options = [this.selected, ...this.options]; }
  }
}
