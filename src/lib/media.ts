export async function requestMedia(constraints: MediaStreamConstraints): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Media devices unavailable');
  }
  return navigator.mediaDevices.getUserMedia(constraints);
}
