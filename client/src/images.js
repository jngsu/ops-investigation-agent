// 한 번에 붙일 수 있는 이미지 수. 서버의 제한과 같아야 한다.
export const MAX_IMAGES = 4;

// 폰 사진은 한 장에 수 MB다. 긴 변을 이만큼으로 줄여 JPEG로 보내면 수백 KB가 된다.
const MAX_EDGE = 1568;
const QUALITY = 0.85;

// 이미지 파일을 줄여서 data URL(JPEG)로 바꾼다. 읽을 수 없는 파일이면 오류가 난다.
export async function toDataUrl(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  // JPEG에는 투명이 없다. 투명한 곳이 검게 나오지 않게 흰색을 깐다.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", QUALITY);
}

// data URL에서 서버로 보낼 base64 부분만 꺼낸다.
export function toBase64(dataUrl) {
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}
