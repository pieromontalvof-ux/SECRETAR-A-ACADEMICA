import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetalleVotacion } from './detalle-votacion';

describe('DetalleVotacion', () => {
  let component: DetalleVotacion;
  let fixture: ComponentFixture<DetalleVotacion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetalleVotacion],
    }).compileComponents();

    fixture = TestBed.createComponent(DetalleVotacion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
