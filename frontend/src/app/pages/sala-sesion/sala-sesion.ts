import { Component, ElementRef, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-sala-sesion',
  imports: [RouterLink],
  templateUrl: './sala-sesion.html',
  styleUrl: './sala-sesion.scss',
})
export class SalaSesion {
  @ViewChild('videoLocal') videoLocal!: ElementRef<HTMLVideoElement>;

  stream: MediaStream | null = null;
  camaraActiva = false;
  microActivo = false;

  async activarCamara() {
    try {
      if (!this.stream || this.stream.getVideoTracks().length === 0) {
        const nuevoStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });

        this.stream = nuevoStream;
        this.videoLocal.nativeElement.srcObject = this.stream;
      }

      this.camaraActiva = !this.camaraActiva;

      this.stream.getVideoTracks().forEach(track => {
        track.enabled = this.camaraActiva;
      });

    } catch (error) {
      console.error('Error cámara:', error);
      alert('No se pudo acceder a la cámara.');
    }
  }

  async activarMicrofono() {
    try {
      if (!this.stream || this.stream.getAudioTracks().length === 0) {
        const audioStream = await navigator.mediaDevices.getUserMedia({
          video: false,
          audio: true,
        });

        if (this.stream) {
          audioStream.getAudioTracks().forEach(track => {
            this.stream!.addTrack(track);
          });
        } else {
          this.stream = audioStream;
        }
      }

      this.microActivo = !this.microActivo;

      this.stream.getAudioTracks().forEach(track => {
        track.enabled = this.microActivo;
      });

    } catch (error) {
      console.error('Error micrófono:', error);
      alert('No se pudo acceder al micrófono.');
    }
  }
}