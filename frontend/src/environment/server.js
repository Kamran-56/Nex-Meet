let IS_PROD = true;

const server = IS_PROD ?
"http://localhost:3000" :
"https://nexmeetbackend-543b.onrender.com"

export default server;