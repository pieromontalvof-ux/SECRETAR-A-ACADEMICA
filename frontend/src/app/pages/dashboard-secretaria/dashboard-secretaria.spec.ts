import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardSecretaria } from './dashboard-secretaria';

describe('DashboardSecretaria', () => {
  let component: DashboardSecretaria;
  let fixture: ComponentFixture<DashboardSecretaria>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardSecretaria],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardSecretaria);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
