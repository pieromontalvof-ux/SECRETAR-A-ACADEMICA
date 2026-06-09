import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalaSesion } from './sala-sesion';

describe('SalaSesion', () => {
  let component: SalaSesion;
  let fixture: ComponentFixture<SalaSesion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalaSesion],
    }).compileComponents();

    fixture = TestBed.createComponent(SalaSesion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
