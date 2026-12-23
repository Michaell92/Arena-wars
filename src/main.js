import "@fontsource/cinzel/latin-700";
import "@fontsource/alegreya-sans/latin-500";
import "@fontsource/alegreya-sans/latin-700";
import { createApp } from "vue";

import App from "./App.vue";
import router from "./router.js";

const app = createApp(App);

app.use(router);

app.mount("#app");
