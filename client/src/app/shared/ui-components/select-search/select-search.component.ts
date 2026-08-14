import {AfterViewInit, Component, ElementRef, Input, OnDestroy, ViewChild} from '@angular/core';
import {MatSelect} from '@angular/material/select';
import {Subject} from 'rxjs';
import {debounceTime, takeUntil} from 'rxjs/operators';
import {SearchableOptions} from '../../searchable-options';

/**
 * A search box that sits at the top of a mat-select panel, so a user can type part of a name
 * instead of scrolling a list of every record in the database.
 *
 * Drop it in as the first child of the mat-select and point it at the SearchableOptions the
 * surrounding form iterates over:
 *
 *   <mat-select formControlName="employee">
 *     <app-select-search [source]="employees" placeholder="Search employees"></app-select-search>
 *     <mat-option *ngFor="let employee of employees.options" [value]="employee.id"> ...
 *
 * Typing is debounced and sent to the server; scrolling to the bottom of the panel appends the
 * next page.
 */
@Component({
  selector: 'app-select-search',
  templateUrl: './select-search.component.html',
  styleUrls: ['./select-search.component.scss']
})
export class SelectSearchComponent implements AfterViewInit, OnDestroy {

  /** Fires when the panel scroll position is this close to the bottom, in pixels. */
  private static readonly LOAD_MORE_THRESHOLD = 48;

  /** Keys mat-select needs for keyboard navigation. Everything else belongs to the search box. */
  private static readonly PASS_THROUGH_KEYS = ['ArrowDown', 'ArrowUp', 'Enter', 'Escape', 'Tab'];

  @Input() source: SearchableOptions<any>;
  @Input() placeholder = 'Type to search';

  @ViewChild('searchInput') searchInput: ElementRef<HTMLInputElement>;

  private readonly typing = new Subject<string>();
  private readonly destroyed = new Subject<void>();
  private panel: HTMLElement = null;
  private readonly onPanelScroll = () => this.checkScroll();

  constructor(private matSelect: MatSelect) {
    this.typing.pipe(
      debounceTime(300),
      takeUntil(this.destroyed)
    ).subscribe((text) => {
      if (this.source) { this.source.search(text); }
    });
  }

  ngAfterViewInit(): void {
    this.matSelect.openedChange.pipe(takeUntil(this.destroyed)).subscribe((opened) => {
      opened ? this.onPanelOpened() : this.onPanelClosed();
    });
  }

  ngOnDestroy(): void {
    this.detachScrollListener();
    this.destroyed.next();
    this.destroyed.complete();
    this.typing.complete();
  }

  onInput(text: string): void {
    // Filtering an already-loaded reference list costs nothing, so it should feel immediate.
    if (this.source && this.source.isLocal) {
      this.source.search(text);
      return;
    }
    this.typing.next(text);
  }

  /**
   * mat-select treats printable keys as type-ahead over its options and space as "select the
   * active option", both of which would fight with the search box, so only navigation keys are
   * allowed to reach it.
   */
  onKeydown(event: KeyboardEvent): void {
    if (!SelectSearchComponent.PASS_THROUGH_KEYS.includes(event.key)) { event.stopPropagation(); }
  }

  clear(): void {
    if (this.searchInput) { this.searchInput.nativeElement.value = ''; }
    if (this.source) { this.source.search(''); }
    this.focusInput();
  }

  private onPanelOpened(): void {
    this.focusInput();
    this.attachScrollListener();
  }

  private onPanelClosed(): void {
    this.detachScrollListener();
    // Leaving a stale term behind would make the next open look like records had gone missing.
    if (this.source && this.source.searchText !== '') { this.clear(); }
  }

  private attachScrollListener(): void {
    // The panel only exists in the DOM while the select is open, so this is deferred a tick.
    setTimeout(() => {
      if (!this.matSelect.panel) { return; }
      this.panel = this.matSelect.panel.nativeElement;
      this.panel.addEventListener('scroll', this.onPanelScroll);
    });
  }

  private detachScrollListener(): void {
    if (!this.panel) { return; }
    this.panel.removeEventListener('scroll', this.onPanelScroll);
    this.panel = null;
  }

  private checkScroll(): void {
    if (!this.panel || !this.source) { return; }
    const distanceToBottom = this.panel.scrollHeight - this.panel.scrollTop - this.panel.clientHeight;
    if (distanceToBottom <= SelectSearchComponent.LOAD_MORE_THRESHOLD) { this.source.loadMore(); }
  }

  private focusInput(): void {
    setTimeout(() => {
      if (this.searchInput) { this.searchInput.nativeElement.focus(); }
    });
  }
}
