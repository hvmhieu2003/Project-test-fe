import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { OverlayPanel, OverlayPanelModule } from 'primeng/overlaypanel';
import { TableModule } from 'primeng/table';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { Subject, finalize, takeUntil } from 'rxjs';
import { ProjectFormDialogComponent } from './components/project-form-dialog/project-form-dialog.component';
import {
  ProjectListCreateRequest,
  ProjectListDto,
  ProjectListFilter
} from './models/project-list.model';
import { ProjectListService } from './services/project-list.service';

type SortField = 'projectCode' | 'projectName' | 'projectType';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    InputTextModule,
    ButtonModule,
    TooltipModule,
    ToastModule,
    ConfirmDialogModule,
    OverlayPanelModule,
    CheckboxModule,
    DropdownModule,
    ProjectFormDialogComponent
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit, OnDestroy {
  readonly pageSize = 10;

  allRows: ProjectListDto[] = [];
  filteredRows: ProjectListDto[] = [];
  displayedRows: ProjectListDto[] = [];

  currentPage = 1;
  totalPages = 1;
  pageOptions: { label: string; value: number }[] = [{ label: '1', value: 1 }];

  loading = false;
  saving = false;

  formSearch: FormGroup;
  sortField: SortField | null = null;
  sortDirection: 'ASC' | 'DESC' = 'ASC';

  // Multi-choice filter cho cột Mã dự án
  allProjectCodes: string[] = [];
  selectedProjectCodes: string[] = [];
  draftSelectedCodes: string[] = [];
  filterSearchText = '';

  dialogVisible = false;
  dialogMode: 'add' | 'edit' = 'add';
  selectedProject: ProjectListDto | null = null;
  confirmDeleteCode = '';

  private readonly destroy$ = new Subject<void>();

  constructor(
    fb: FormBuilder,
    private readonly projectListService: ProjectListService,
    private readonly messageService: MessageService,
    private readonly confirmationService: ConfirmationService
  ) {
    this.formSearch = fb.group({
      keyword: ['']
    });
  }

  ngOnInit(): void {
    this.loadData();
  }

  get filteredCodeOptions(): string[] {
    const q = this.filterSearchText.trim().toLowerCase();
    if (!q) return this.allProjectCodes;
    return this.allProjectCodes.filter((code) => code.toLowerCase().includes(q));
  }

  get isCodeFilterActive(): boolean {
    return this.selectedProjectCodes.length > 0;
  }

  loadData(): void {
    const filter: ProjectListFilter = {
      keyword: this.formSearch.get('keyword')?.value?.trim() || null
    };

    this.loading = true;
    this.projectListService
      .getList(filter)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.loading = false))
      )
      .subscribe({
        next: (res) => {
          if (res && !res.isError) {
            this.allRows = res.data ?? [];
            this.allProjectCodes = Array.from(
              new Set(this.allRows.map((r) => r.projectCode).filter(Boolean))
            ).sort((a, b) => a.localeCompare(b, 'vi'));

            // Giữ lại các mã đang chọn nếu vẫn còn trong danh sách mới
            this.selectedProjectCodes = this.selectedProjectCodes.filter((c) =>
              this.allProjectCodes.includes(c)
            );
            this.currentPage = 1;
            this.applyFilterAndPagination();
          } else {
            this.showError(res?.message || 'Không thể tải danh sách dự án');
          }
        },
        error: () => {
          this.showError('Không kết nối được tới máy chủ Backend');
        }
      });
  }

  search(): void {
    this.currentPage = 1;
    this.loadData();
  }

  openCodeFilter(event: Event, panel: OverlayPanel): void {
    event.stopPropagation();
    this.draftSelectedCodes = [...this.selectedProjectCodes];
    this.filterSearchText = '';
    panel.toggle(event);
  }

  toggleSelectAllDraft(): void {
    const visibleCodes = this.filteredCodeOptions;
    const allSelected = visibleCodes.every((c) => this.draftSelectedCodes.includes(c));
    if (allSelected) {
      this.draftSelectedCodes = this.draftSelectedCodes.filter((c) => !visibleCodes.includes(c));
    } else {
      const merged = new Set([...this.draftSelectedCodes, ...visibleCodes]);
      this.draftSelectedCodes = Array.from(merged);
    }
  }

  clearCodeFilter(panel: OverlayPanel): void {
    this.draftSelectedCodes = [];
    this.selectedProjectCodes = [];
    this.currentPage = 1;
    this.applyFilterAndPagination();
    panel.hide();
  }

  applyCodeFilter(panel: OverlayPanel): void {
    this.selectedProjectCodes = [...this.draftSelectedCodes];
    this.currentPage = 1;
    this.applyFilterAndPagination();
    panel.hide();
  }

  private applyFilterAndPagination(): void {
    if (this.selectedProjectCodes.length > 0) {
      const selectedSet = new Set(this.selectedProjectCodes);
      this.filteredRows = this.allRows.filter((row) => selectedSet.has(row.projectCode));
    } else {
      this.filteredRows = [...this.allRows];
    }

    this.totalPages = Math.max(1, Math.ceil(this.filteredRows.length / this.pageSize));
    if (this.currentPage > this.totalPages) {
      this.currentPage = this.totalPages;
    }

    this.pageOptions = Array.from({ length: this.totalPages }, (_, i) => ({
      label: String(i + 1),
      value: i + 1
    }));

    this.sliceCurrentPage();
  }

  private sliceCurrentPage(): void {
    const start = (this.currentPage - 1) * this.pageSize;
    const pageRows = this.filteredRows.slice(start, start + this.pageSize);
    this.displayedRows = this.sortCurrentPageRows(pageRows);
  }

  // Sort trực tiếp trên các bản ghi của trang hiện tại
  toggleSort(field: SortField): void {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'ASC' ? 'DESC' : 'ASC';
    } else {
      this.sortField = field;
      this.sortDirection = 'ASC';
    }
    this.displayedRows = this.sortCurrentPageRows([...this.displayedRows]);
  }

  private sortCurrentPageRows(rows: ProjectListDto[]): ProjectListDto[] {
    if (!this.sortField) return rows;
    const field = this.sortField;
    const dir = this.sortDirection === 'ASC' ? 1 : -1;
    return [...rows].sort((a, b) =>
      dir * (a[field] || '').localeCompare(b[field] || '', 'vi', { numeric: true })
    );
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.sliceCurrentPage();
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.sliceCurrentPage();
    }
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.sliceCurrentPage();
  }

  openAdd(): void {
    this.dialogMode = 'add';
    this.selectedProject = null;
    this.dialogVisible = true;
  }

  openEdit(row: ProjectListDto): void {
    this.dialogMode = 'edit';
    this.selectedProject = { ...row };
    this.dialogVisible = true;
  }

  closeDialog(): void {
    this.dialogVisible = false;
    this.selectedProject = null;
  }

  handleSubmit(payload: ProjectListCreateRequest & { id?: number }): void {
    this.saving = true;

    if (this.dialogMode === 'edit' && payload.id) {
      this.projectListService
        .update({
          id: payload.id,
          projectCode: payload.projectCode,
          projectName: payload.projectName,
          projectType: payload.projectType
        })
        .pipe(
          takeUntil(this.destroy$),
          finalize(() => (this.saving = false))
        )
        .subscribe({
          next: (res) => {
            if (res && !res.isError) {
              this.showSuccess(res.message || 'Cập nhật dự án thành công');
              this.closeDialog();
              this.loadData();
            } else {
              this.showError(res?.message || 'Cập nhật dự án thất bại');
            }
          },
          error: () => this.showError('Lỗi kết nối khi cập nhật dự án')
        });
      return;
    }

    this.projectListService
      .create({
        projectCode: payload.projectCode,
        projectName: payload.projectName,
        projectType: payload.projectType
      })
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => (this.saving = false))
      )
      .subscribe({
        next: (res) => {
          if (res && !res.isError) {
            this.showSuccess(res.message || 'Thêm mới dự án thành công');
            this.closeDialog();
            this.loadData();
          } else {
            this.showError(res?.message || 'Thêm mới dự án thất bại');
          }
        },
        error: () => this.showError('Lỗi kết nối khi thêm mới dự án')
      });
  }

  confirmDelete(row: ProjectListDto): void {
    this.confirmDeleteCode = row.projectCode;
    this.confirmationService.confirm({
      header: 'Xác nhận xóa',
      message: 'Bạn có chắc chắn muốn xóa bản ghi?',
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Đồng ý',
      rejectLabel: 'Không',
      acceptIcon: 'pi pi-check',
      rejectIcon: 'pi pi-times',
      acceptButtonStyleClass: 'confirm-accept-btn',
      rejectButtonStyleClass: 'confirm-reject-btn',
      accept: () => {
        this.projectListService
          .deleteProjects({ ids: [row.id] })
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: (res) => {
              if (res && !res.isError) {
                this.showSuccess(res.message || 'Xóa dự án thành công');
                this.loadData();
              } else {
                this.showError(res?.message || 'Xóa dự án thất bại');
              }
            },
            error: () => this.showError('Lỗi kết nối khi xóa dự án')
          });
      }
    });
  }

  private showSuccess(detail: string): void {
    this.messageService.add({ severity: 'success', summary: 'Thành công', detail, life: 3000 });
  }

  private showError(detail: string): void {
    this.messageService.add({ severity: 'error', summary: 'Thông báo lỗi', detail, life: 4000 });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
