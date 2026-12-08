import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
// Keep concurrency low: two or three parallel tabs fill a 16 GB machine.
Config.setConcurrency(3);
