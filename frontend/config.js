import { io } from "socket.io-client";
import axios from "axios";

const local = true;
const port = 4567;
const domainHost = "ec2-54-158-229-227.compute-1.amazonaws.com";
export const serverUrl = local ? `http://localhost:${port}` : `http://${domainHost}:${port}`;
export const defaultImageUrl =
    "https://static.vecteezy.com/system/resources/previews/024/983/914/non_2x/simple-user-default-icon-free-png.png";
export const socket = io.connect(serverUrl);
axios.defaults.withCredentials = true;

// export const getUserId = () => {
//     const raw = sessionStorage.getItem("userId");
//     if (!raw) return null;
//     const id = parseInt(raw, 10);
//     return Number.isInteger(id) ? id : null;
// }