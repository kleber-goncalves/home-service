import { createAppHandler } from "../server/app-gateway.js";

const handler = createAppHandler({ logger: console });

export default {
    async fetch(request) {
        return handler(request);
    },
};
