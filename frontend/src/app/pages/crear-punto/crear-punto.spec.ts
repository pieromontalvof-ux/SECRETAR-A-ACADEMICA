import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CrearPunto } from './crear-punto';

describe('CrearPunto', () => {
  let component: CrearPunto;
  let fixture: ComponentFixture<CrearPunto>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CrearPunto],
    }).compileComponents();

    fixture = TestBed.createComponent(CrearPunto);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
