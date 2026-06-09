import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetallePunto } from './detalle-punto';

describe('DetallePunto', () => {
  let component: DetallePunto;
  let fixture: ComponentFixture<DetallePunto>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetallePunto],
    }).compileComponents();

    fixture = TestBed.createComponent(DetallePunto);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
