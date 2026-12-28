// Página chica para los enlaces que llegan por mail
const pagina = (titulo, cuerpo) => `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><meta name="robots" content="noindex" /><title>${titulo}</title>
<style>body{margin:0;padding:90px 20px;background:#f3f8f8;color:#56606e;font:17px/1.6 Inter,"Segoe UI",Arial,sans-serif;text-align:center}main{max-width:440px;margin:0 auto;padding:38px 30px;border-radius:20px;background:#fff}h1{margin:0 0 12px;color:#050f45;font-size:27px;line-height:1.2}label{display:block;margin:0 0 20px}input{width:110px;margin-top:8px;padding:10px;border:1px solid #ccd5e0;border-radius:10px;font:inherit;text-align:center}button{padding:14px 32px;border:0;border-radius:30px;background:#050f45;color:#fff;font:700 16px/1 inherit;font-family:inherit;cursor:pointer}</style></head><body><main><h1>${titulo}</h1>${cuerpo}</main></body></html>`;

module.exports = pagina;
