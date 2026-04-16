import { getGoogleTasksObj } from "./index.ts";

const googleTasks = await getGoogleTasksObj();

const listsRes = await googleTasks.tasklists.list();

const dailyListId = "MDg0ODYyNDQ3OTU3NDQ3OTkxNTA6MDow";
