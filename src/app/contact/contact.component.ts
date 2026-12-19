import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { SharedModule } from '../shared/shared.module';
import { environment } from '../../environments/environment';

interface ContactRequest {
  name: string;
  email: string;
  phone: string;
  city: string;
  loanType: string;
  loanAmount: string;
  message: string;
}

interface ContactResponse {
  success: boolean;
  message: string;
  data: { id: string };
  integrations: {
    googleSheets: 'fulfilled' | 'rejected';
    email: 'fulfilled' | 'rejected';
  };
}

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [CommonModule, FormsModule, SharedModule],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css'
})
export class ContactComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);

  formData: ContactRequest = this.emptyForm();
  successMessage = '';
  errorMessage = '';
  isSubmitting = false;

  consultationDate = '';
  selectedPlatform = 'zoom';
  contactEmail = 'karzamaaf@gmail.com';
  minDate = '';

  ngOnInit(): void {
    this.minDate = new Date().toISOString().slice(0, 16);
  }

  submitForm(): void {
    if (this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    this.successMessage = '';
    this.errorMessage = '';

    this.http.post<ContactResponse>(
      `${environment.apiUrl}/v1/contact`,
      this.formData
    ).subscribe({
      next: (response) => {
        this.successMessage = `${response.message} Reference: ${response.data.id}`;

        const failedIntegrations = Object.entries(response.integrations)
          .filter(([, status]) => status === 'rejected')
          .map(([integration]) => integration === 'googleSheets' ? 'spreadsheet sync' : 'email notification');

        if (failedIntegrations.length > 0) {
          this.errorMessage = `Your request was saved, but ${failedIntegrations.join(' and ')} could not be completed. Please contact us if you need confirmation.`;
        }

        this.formData = this.emptyForm();
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = error.error?.message
          || 'We could not submit your request. Please try again or call us directly.';
      }
    }).add(() => {
      this.isSubmitting = false;
    });
  }

  bookConsultation(): void {
    if (!this.consultationDate) {
      this.errorMessage = 'Please select a date and time for consultation.';
      return;
    }

    const selectedDate = new Date(this.consultationDate);
    const now = new Date();

    if (selectedDate <= now) {
      this.errorMessage = 'Please select a future date and time.';
      return;
    }

    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);

    if (selectedDate > maxDate) {
      this.errorMessage = 'Please select a date within the next 30 days.';
      return;
    }

    this.successMessage = `Free 10-minute video consultation selected for ${selectedDate.toLocaleString()} on ${this.selectedPlatform}. Please contact us to confirm your booking.`;
    this.errorMessage = '';
    this.consultationDate = '';
    this.selectedPlatform = 'zoom';
  }

  ngOnDestroy(): void {
    this.formData = this.emptyForm();
  }

  private emptyForm(): ContactRequest {
    return {
      name: '',
      email: '',
      phone: '',
      city: '',
      loanType: '',
      loanAmount: '',
      message: ''
    };
  }
}
