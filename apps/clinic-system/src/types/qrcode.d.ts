declare module "qrcode" {
  interface ToDataURLOptions {
    margin?: number;
    width?: number;
  }
  interface QRCodeStatic {
    toDataURL(text: string, options?: ToDataURLOptions): Promise<string>;
  }
  const QRCode: QRCodeStatic;
  export default QRCode;
}
