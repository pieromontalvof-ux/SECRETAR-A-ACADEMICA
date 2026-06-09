import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Resoluciones } from './resoluciones';

describe('Resoluciones', () => {
  let component: Resoluciones;
  let fixture: ComponentFixture<Resoluciones>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Resoluciones],
    }).compileComponents();

    fixture = TestBed.createComponent(Resoluciones);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
