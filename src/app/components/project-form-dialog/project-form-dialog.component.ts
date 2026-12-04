import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { DividerModule } from 'primeng/divider';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { PROJECT_TYPES, ProjectListCreateRequest, ProjectListDto } from '../../models/project-list.model';

@Component({
  selector: 'app-project-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DialogModule,
    DividerModule,
    InputTextModule,
    DropdownModule,
    ButtonModule
  ],
  templateUrl: './project-form-dialog.component.html',
  styleUrl: './project-form-dialog.component.scss'
})
export class ProjectFormDialogComponent implements OnChanges {
  @Input() visible = false;
  @Input() mode: 'add' | 'edit' = 'add';
  @Input() project: ProjectListDto | null = null;
  @Input() saving = false;

  @Output() closeDialog = new EventEmitter<void>();
  @Output() submitForm = new EventEmitter<ProjectListCreateRequest & { id?: number }>();

  readonly projectTypes = PROJECT_TYPES;
  readonly form: FormGroup;
  submitted = false;

  constructor(fb: FormBuilder) {
    this.form = fb.group({
      id: [null],
      projectCode: ['', [Validators.required]],
      projectName: ['', [Validators.required]],
      projectType: [null, [Validators.required]]
    });
  }

  get headerTitle(): string {
    return this.mode === 'edit' ? 'Cập nhật' : 'Thêm mới';
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['visible'] || changes['project'] || changes['mode']) {
      if (this.visible) {
        this.submitted = false;
        if (this.mode === 'edit' && this.project) {
          this.form.reset({
            id: this.project.id,
            projectCode: this.project.projectCode,
            projectName: this.project.projectName,
            projectType: this.project.projectType
          });
        } else {
          this.form.reset({
            id: null,
            projectCode: '',
            projectName: '',
            projectType: null
          });
        }
      }
    }
  }

  hasError(controlName: string): boolean {
    const control = this.form.get(controlName);
    if (!control) return false;
    const val = control.value;
    const isEmpty = val === null || val === undefined || String(val).trim() === '';
    return (this.submitted || control.touched) && (control.invalid || isEmpty);
  }

  save(): void {
    this.submitted = true;
    const raw = this.form.getRawValue();
    const code = String(raw.projectCode ?? '').trim();
    const name = String(raw.projectName ?? '').trim();
    const type = raw.projectType ? String(raw.projectType).trim() : '';

    if (!code || !name || !type) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitForm.emit({
      id: this.mode === 'edit' ? raw.id : undefined,
      projectCode: code,
      projectName: name,
      projectType: type
    });
  }

  cancel(): void {
    this.submitted = false;
    this.closeDialog.emit();
  }

  onVisibleChange(isVisible: boolean): void {
    if (!isVisible) {
      this.cancel();
    }
  }
}
