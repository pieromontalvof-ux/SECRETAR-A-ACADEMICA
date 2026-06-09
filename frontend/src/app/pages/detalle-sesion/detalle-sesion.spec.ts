import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetalleSesion } from './detalle-sesion';

describe('DetalleSesion', () => {
  let component: DetalleSesion;
  let fixture: ComponentFixture<DetalleSesion>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetalleSesion],
    }).compileComponents();

    fixture = TestBed.createComponent(DetalleSesion);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
