import GalleryApp from "./component/React.memo,usememo, usecallback";
import TaskManagerApp from "./component/UserReducerContextApi";
import SearchApp from "./component/UseState&UseEffect";
import AdvancedPatternsApp from "./component/advanced component patterns";
import DashboardApp from "./component/Complete Dashboard App";
import ECommerceCartApp from "./E-Commerce Cart ";
import TaskDashboard from "./component/Taskboard";
import JobPortalApp from "./component/Jobportal";

export default function Page() {
    return (
        <main className="space-y-6 py-4 sm:py-6">
            <ECommerceCartApp />
           <SearchApp />
           <TaskManagerApp />
                     <TaskDashboard />
                     <JobPortalApp />
            <GalleryApp />
            <AdvancedPatternsApp />
          <DashboardApp />
        </main>
    );
}


