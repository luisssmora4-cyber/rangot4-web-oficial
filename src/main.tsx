import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { OrderFilesPage } from "./components/site/OrderFilesPage";

const orderFilesToken=new URLSearchParams(window.location.search).get("orderFiles");
createRoot(document.getElementById("root")!).render(orderFilesToken ? <OrderFilesPage token={orderFilesToken}/> : <App />);
