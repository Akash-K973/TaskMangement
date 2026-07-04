import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../App.css";

// Ensure credentials/cookies are sent with axios
axios.defaults.withCredentials = true;

const Dashboard = () => {
  const navigate = useNavigate();
  
  // App States
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState("all"); // 'all', 'pending', 'completed'
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Add Task Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [taskName, setTaskName] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskCategory, setTaskCategory] = useState("");
  const [addLoading, setAddLoading] = useState(false);

  // Edit Task Modal State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  // Delete Confirm State
  const [deleteConfirmTaskId, setDeleteConfirmTaskId] = useState(null);

  // Fetch user from localStorage
  useEffect(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) {
      navigate("/login");
      return;
    }
    setUser(JSON.parse(localUser));
  }, [navigate]);

  // Debounced search / fetch tasks
  useEffect(() => {
    const localUser = localStorage.getItem("user");
    if (!localUser) return;

    if (searchQuery.trim() === "") {
      fetchTasks();
    } else {
      const delayDebounceFn = setTimeout(() => {
        handleSearch(searchQuery);
      }, 300);

      return () => clearTimeout(delayDebounceFn);
    }
  }, [searchQuery]);

  const handleSearch = async (query) => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(`/task/search/${encodeURIComponent(query)}`);
      
      // Backend returns string "Please login!" if not authenticated
      if (typeof response.data === "string" && response.data.includes("Please login")) {
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      if (response.data && response.data.Task) {
        setTasks([response.data.Task]);
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to search tasks.");
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get("/task/all");
      
      // Backend returns string "Please login!" if not authenticated
      if (typeof response.data === "string" && response.data.includes("Please login")) {
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }
      
      if (Array.isArray(response.data)) {
        setTasks(response.data);
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to fetch tasks. Please verify the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    navigate("/login");
  };

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!taskName.trim()) return;

    setAddLoading(true);
    try {
      // Backend route: POST /task/add expects {name, description, catagory}
      const response = await axios.post("/task/add", {
        name: taskName,
        description: taskDesc,
        catagory: taskCategory || "General",
      });

      if (response.data && typeof response.data !== "string") {
        setTasks((prev) => [response.data, ...prev]);
        setShowAddModal(false);
        // Reset inputs
        setTaskName("");
        setTaskDesc("");
        setTaskCategory("");
      } else {
        setError(typeof response.data === "string" ? response.data : "Failed to add task.");
      }
    } catch (err) {
      console.error(err);
      setError("Error adding task.");
    } finally {
      setAddLoading(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      // Backend route: DELETE /task/delete/:taskId
      const response = await axios.delete(`/task/delete/${taskId}`);
      if (response.data && response.data.message === "Delete successfully!") {
        setTasks((prev) => prev.filter((t) => t._id !== taskId));
        setDeleteConfirmTaskId(null);
      } else {
        setError("Failed to delete task.");
      }
    } catch (err) {
      console.error(err);
      setError("Error deleting task.");
    }
  };

  const handleOpenEdit = (task) => {
    setEditingTask(task);
    setEditName(task.name || "");
    setEditDesc(task.description || "");
    setEditCategory(task.catagory || "");
    setEditStatus(task.status || "pending");
    setShowEditModal(true);
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    if (!editingTask) return;

    setEditLoading(true);
    try {
      // Backend route: PUT /task/update/:taskId
      const response = await axios.put(`/task/update/${editingTask._id}`, {
        name: editName,
        description: editDesc,
        catagory: editCategory,
        status: editStatus,
      });

      if (response.data && response.data.Task) {
        setTasks((prev) =>
          prev.map((t) => (t._id === editingTask._id ? response.data.Task : t))
        );
        setShowEditModal(false);
        setEditingTask(null);
      } else {
        setError("Failed to update task.");
      }
    } catch (err) {
      console.error(err);
      setError("Error updating task.");
    } finally {
      setEditLoading(false);
    }
  };

  const handleToggleStatus = async (task) => {
    const newStatus = task.status === "completed" ? "pending" : "completed";
    try {
      // Backend route: PUT /task/update/:taskId
      const response = await axios.put(`/task/update/${task._id}`, {
        status: newStatus,
      });

      if (response.data && response.data.Task) {
        setTasks((prev) =>
          prev.map((t) => (t._id === task._id ? response.data.Task : t))
        );
      }
    } catch (err) {
      console.error(err);
      setError("Error updating task status.");
    }
  };

  // Filter Tasks
  const filteredTasks = tasks.filter((task) => {
    if (activeTab === "pending") return task.status === "pending";
    if (activeTab === "completed") return task.status === "completed";
    return true; // 'all'
  });

  const pendingCount = tasks.filter((t) => t.status === "pending").length;
  const completedCount = tasks.filter((t) => t.status === "completed").length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans relative overflow-hidden">
      
      {/* TOP HEADER */}
      <header className="sticky top-0 z-30 w-full bg-slate-900/60 backdrop-blur-md border-b border-slate-800/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-violet-600 rounded-xl">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight bg-violet-400 bg-clip-text text-transparent">
            Task Management
          </h1>
        </div>

        {user && (
          <div className="flex items-center gap-3 bg-slate-800/40 border border-slate-700/50 rounded-full py-1.5 pl-3 pr-4 shadow-inner">
            <div className="w-7 h-7 rounded-full bg-pink-500 flex items-center justify-center font-bold text-sm text-white capitalize shadow-md">
              {user.firstName ? user.firstName[0] : "U"}
            </div>
            <span className="text-sm font-semibold text-slate-200 capitalize">
              Hi, {user.firstName || "User"}!
            </span>
          </div>
        )}
      </header>

      {/* MAIN CONTAINER LAYOUT */}
      <div className="flex-1 flex flex-col lg:flex-row relative">
        
        {/* LEFT / CENTER PANEL: TASKS LIST */}
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto max-w-5xl mx-auto w-full pb-24 lg:pb-8">
          <input
            type="text"
            placeholder="Search task by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950/50 border border-white/10 rounded-xl px-4 py-2.5 my-5 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 placeholder:text-slate-600 transition"
          />
          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{error}</span>
            </div>
            
          )}
            
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-xl font-bold text-white capitalize">
                {activeTab} Tasks
              </h2>
              <p className="text-slate-400 text-xs mt-1">
                Showing {filteredTasks.length} {filteredTasks.length === 1 ? "task" : "tasks"}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <span className="w-10 h-10 border-4 border-violet-600 border-t-transparent rounded-full animate-spin"></span>
              <p className="text-slate-400 text-sm">Loading your dashboard tasks...</p>
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-3xl p-10 text-center flex flex-col items-center justify-center min-h-[300px]">
              <div className="p-4 bg-slate-800/50 rounded-2xl mb-4 text-slate-500 border border-slate-700/30">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0a2 2 0 01-2 2H6a2 2 0 01-2-2m16 0V9a2 2 0 00-2-2H6a2 2 0 00-2 2v2m16 4h-2m-10 0H4" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-300">No Tasks Found</h3>
              <p className="text-slate-500 text-sm max-w-sm mt-2">
                {activeTab === "all"
                  ? "Get started by adding your first task using the right side dashboard panel!"
                  : `You don't have any ${activeTab} tasks currently.`}
              </p>
              {activeTab === "all" && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="mt-6 px-5 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white transition active:scale-[0.98] shadow-lg shadow-indigo-600/20"
                >
                  Create New Task
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTasks.map((task) => (
                <div
                  key={task._id}
                  className={`bg-slate-900/50 border rounded-2xl p-5 hover:border-slate-700/80 transition-all duration-300 flex flex-col justify-between group relative overflow-hidden shadow-lg ${
                    task.status === "completed" ? "border-emerald-950/40 bg-emerald-950/5" : "border-slate-800/80"
                  }`}
                >
                  {/* Category Pill Tag */}
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-1 text-[10px] font-semibold tracking-wider rounded-lg uppercase bg-slate-800 text-slate-300 border border-slate-700/50">
                      {task.catagory || "General"}
                    </span>
                    <h1>hi</h1>
                    
                    {/* Tiny Status Indicator */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-medium text-slate-400 capitalize">{task.status}</span>
                    </div>
                  </div>

                  {/* Task Content */}
                  <div className="mb-4 flex-1">
                    <h3
                      className={`text-base font-bold text-slate-100 mb-1 group-hover:text-white transition line-clamp-1 ${
                        task.status === "completed" ? "line-through text-slate-400" : ""
                      }`}
                    >
                      {task.name}
                    </h3>
                    <p className={`text-slate-400 text-xs line-clamp-3 leading-relaxed ${task.status === "completed" ? "text-slate-500" : ""}`}>
                      {task.description || "No description provided."}
                    </p>
                  </div>

                  {/* Task Metadata & Action Bar */}
                  <div className="pt-4 border-t border-slate-800/60 flex items-center justify-between gap-4">
                    {/* Created Date */}
                    <div className="flex items-center gap-1.5 text-slate-500 text-[10px]">
                      <span>
                        {task.date ? new Date(task.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "N/A"}
                      </span>
                    </div>

                    {/* Actions Button Group */}
                    <div className="flex items-center gap-2">
                      {/* Check Toggle Status Button */}
                      <button
                        onClick={() => handleToggleStatus(task)}
                        title={task.status === "completed" ? "Mark as Pending" : "Mark as Completed"}
                        className={`p-1.5 rounded-lg border transition ${
                          task.status === "completed"
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20"
                            : "bg-slate-800 border-slate-700/50 text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"
                        }`}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                        </svg>
                      </button>

                      {/* Edit Button */}
                      <button
                        onClick={() => handleOpenEdit(task)}
                        title="Edit Task Details"
                        className="p-1.5 rounded-lg bg-slate-800 border border-slate-700/50 text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>

                      {/* Delete Button */}
                      {deleteConfirmTaskId === task._id ? (
                        <button
                          onClick={() => handleDeleteTask(task._id)}
                          onMouseLeave={() => setDeleteConfirmTaskId(null)}
                          className="px-2.5 py-1.5 text-[10px] font-bold rounded-lg bg-red-600 text-white hover:bg-red-500 transition-all duration-200 animate-pulse shadow-md shadow-red-600/30"
                        >
                          Confirm?
                        </button>
                      ) : (
                        <button
                          onClick={() => setDeleteConfirmTaskId(task._id)}
                          title="Delete Task"
                          className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        {/* RIGHT SIDEBAR: DASHBOARD PANEL */}
        <aside className="w-full lg:w-80 bg-slate-900/60 backdrop-blur-md border-t lg:border-t-0 lg:border-l border-slate-800/80 p-6 flex flex-col gap-6 lg:h-[calc(100vh-73px)] lg:sticky lg:top-[73px] z-20">
          
          {/* Section: Action buttons */}
          <div className="space-y-3">
            <button
              onClick={() => setShowAddModal(true)}
              className="w-full py-3.5 px-4 font-bold text-sm text-white bg-indigo-600 rounded-xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 "
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
              </svg>
              Add Task
            </button>
          </div>

          <hr className="border-slate-800/80" />

          {/* Section: Nav Tabs */}
          <div className="flex-1 flex flex-col gap-1.5">
            <h4 className="text-slate-500 text-[10px] font-bold tracking-wider uppercase mb-1 px-2">Navigation</h4>
            
            {/* All Tasks Tab */}
            <button
              onClick={() => setActiveTab("all")}
              className={`w-full py-2.5 px-3 rounded-xl font-semibold text-sm flex items-center justify-between transition-all ${
                activeTab === "all"
                  ? "bg-slate-800 text-white border border-slate-700/50 shadow-inner"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
                All Tasks
              </span>
              <span className="px-2 py-0.5 rounded-lg text-xs bg-slate-900/60 border border-slate-800 text-slate-400">
                {tasks.length}
              </span>
            </button>

            {/* Pending Tasks Tab */}
            <button
              onClick={() => setActiveTab("pending")}
              className={`w-full py-2.5 px-3 rounded-xl font-semibold text-sm flex items-center justify-between transition-all ${
                activeTab === "pending"
                  ? "bg-slate-800 text-white border border-slate-700/50 shadow-inner"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Pending Tasks
              </span>
              <span className="px-2 py-0.5 rounded-lg text-xs bg-amber-500/10 border border-amber-500/20 text-amber-400">
                {pendingCount}
              </span>
            </button>

            {/* Completed Tasks Tab */}
            <button
              onClick={() => setActiveTab("completed")}
              className={`w-full py-2.5 px-3 rounded-xl font-semibold text-sm flex items-center justify-between transition-all ${
                activeTab === "completed"
                  ? "bg-slate-800 text-white border border-slate-700/50 shadow-inner"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Completed Tasks
              </span>
              <span className="px-2 py-0.5 rounded-lg text-xs bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                {completedCount}
              </span>
            </button>
          </div>

          <hr className="border-slate-800/80" />

          {/* Section: Logout */}
          <div>
            <button
              onClick={handleLogout}
              className="w-full py-2.5 px-3 rounded-xl font-bold text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all flex items-center gap-2.5"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Logout
            </button>
          </div>
        </aside>
      </div>

      {/* ========================================================================= */}
      {/* ADD TASK MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setShowAddModal(false)}></div>
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-white">Create New Task</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleAddTask} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Task Name *</label>
                <input
                  type="text"
                  value={taskName}
                  onChange={(e) => setTaskName(e.target.value)}
                  placeholder="e.g. Design Landing Page"
                  required
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 placeholder:text-slate-700 transition"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Category / Tag</label>
                <input
                  type="text"
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                  placeholder="e.g. Work, Personal, Shopping"
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 placeholder:text-slate-700 transition"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Description</label>
                <textarea
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Provide details about the task..."
                  rows="3"
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 placeholder:text-slate-700 transition resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={addLoading}
                className="w-full mt-4 py-3 font-semibold text-sm rounded-xl text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-[0.98] transition disabled:opacity-50 shadow-lg shadow-indigo-600/20"
              >
                {addLoading ? "Saving Task..." : "Add Task"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* EDIT TASK MODAL */}
      {showEditModal && editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setShowEditModal(false)}></div>
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 p-6 rounded-3xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-white">Update Task Details</h3>
              <button onClick={() => setShowEditModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleUpdateTask} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Task Name *</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Category / Tag</label>
                <input
                  type="text"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1 col-span-2">
                  <label className="text-xs font-semibold text-slate-400">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition"
                  >
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-400">Description</label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows="3"
                  className="w-full bg-slate-950/50 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={editLoading}
                className="w-full mt-4 py-3 font-semibold text-sm rounded-xl text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 active:scale-[0.98] transition disabled:opacity-50 shadow-lg shadow-indigo-600/20"
              >
                {editLoading ? "Updating Task..." : "Update Task"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;