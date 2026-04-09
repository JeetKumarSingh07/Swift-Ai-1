import { Router, type IRouter } from "express";
import healthRouter from "./health";
import aiRouter from "./ai";
import fastRouter from "./fast";

const router: IRouter = Router();

router.use(healthRouter);
router.use(aiRouter);
router.use(fastRouter);

export default router;
