import { ComponentFixture, TestBed } from '@angular/core/testing';

import { HistorialSesiones } from './historial-sesiones';

describe('HistorialSesiones', () => {
  let component: HistorialSesiones;
  let fixture: ComponentFixture<HistorialSesiones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistorialSesiones],
    }).compileComponents();

    fixture = TestBed.createComponent(HistorialSesiones);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
