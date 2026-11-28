import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { ConfirmationDialogService } from './confirmation-dialog.service';
import { SimpleConfirmationDialog } from './simple-confirmation-dialog/simple-confirmation-dialog';

describe('ConfirmationDialogService', () => {
  let service: ConfirmationDialogService;
  let dialog: { open: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    dialog = { open: vi.fn() };
    TestBed.configureTestingModule({
      providers: [{ provide: MatDialog, useValue: dialog }],
    });
    service = TestBed.inject(ConfirmationDialogService);
  });

  function stubDialogResult(result: boolean | undefined) {
    dialog.open.mockReturnValue({ afterClosed: () => of(result) } as Partial<MatDialogRef<unknown>>);
  }

  it('opens SimpleConfirmationDialog with the given data', () => {
    stubDialogResult(true);
    const data = { title: 'Archive?', message: 'Are you sure?' };

    service.confirm(data).subscribe();

    expect(dialog.open).toHaveBeenCalledWith(SimpleConfirmationDialog, { data, width: '400px' });
  });

  it('resolves true when the dialog closes with true', () => {
    stubDialogResult(true);
    let result: boolean | undefined;

    service.confirm({ title: 't', message: 'm' }).subscribe((r) => (result = r));

    expect(result).toBe(true);
  });

  it('resolves false when the dialog is dismissed (undefined) or closed with false', () => {
    stubDialogResult(undefined);
    let result: boolean | undefined;
    service.confirm({ title: 't', message: 'm' }).subscribe((r) => (result = r));
    expect(result).toBe(false);

    stubDialogResult(false);
    service.confirm({ title: 't', message: 'm' }).subscribe((r) => (result = r));
    expect(result).toBe(false);
  });
});
