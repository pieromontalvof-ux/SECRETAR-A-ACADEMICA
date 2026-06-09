import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EditarPunto } from './editar-punto';

describe('EditarPunto', () => {
  let component: EditarPunto;
  let fixture: ComponentFixture<EditarPunto>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditarPunto],
    }).compileComponents();

    fixture = TestBed.createComponent(EditarPunto);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
