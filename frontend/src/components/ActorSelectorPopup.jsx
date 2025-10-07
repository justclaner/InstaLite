import React, { useState, useRef, useCallback } from "react";
import { FaSpinner } from "react-icons/fa";
import axios from "axios";
import { serverUrl } from "../../config.js";

const ActorSelector = ({ onActorSelect }) => {
	// local state
	const [file, setFile] = useState(null);
	const [localPreview, setLocalPreview] = useState(null);
	const [uploadUrl, setUploadUrl] = useState("");
	const [results, setResults] = useState([]);
	const [status, setStatus] = useState("idle");
	// "idle" | "ready" | "processing" | "error"
	const [error, setError] = useState("");

	const fileInputRef = useRef();

	const reset = () => {
		if (localPreview) URL.revokeObjectURL(localPreview);
		setFile(null);
		setLocalPreview(null);
		setUploadUrl("");
		setResults([]);
		setStatus("idle");
		setError("");
		if (fileInputRef.current) fileInputRef.current.value = null;
	};

	// handle a new File (from input or drop)
	const handleFile = (f) => {
		if (!f) return;
		reset();
		setFile(f);
		setLocalPreview(URL.createObjectURL(f));
		setStatus("ready");
	};

	const onDrop = (e) => {
		e.preventDefault();
		if (e.dataTransfer.files.length) {
			handleFile(e.dataTransfer.files[0]);
		}
	};
	const onDragOver = (e) => e.preventDefault();
	const onFileChange = (e) => {
		if (e.target.files.length) handleFile(e.target.files[0]);
	};

	const processImage = async (e) => {
		e.preventDefault();
		if (!file) return;
		setStatus("processing");
		setError("");

		try {

			// 1) upload
			const formData = new FormData();
			formData.append("image", file);
			console.log("Attempting to upload...");

			const { data: uploadData } = await axios.post(
				`${serverUrl}/images/upload`, formData,
				{ headers: { "Content-Type": "multipart/form-data" } });

			console.log("Upload response:", uploadData);
			const url = uploadData.imageURL || uploadData.imageUrl;
			setUploadUrl(url);

			const fileKey = uploadData.fileKey;

			await new Promise(r => setTimeout(r, 2000));

			// 2) get embedding
			const { data: embData } = await axios.post(
				`${serverUrl}/face/get_embedding`,
				{ fileKey }
			);
			const embedding = embData.embeddings;

			// 3) fetch matches
			const { data: matchData } = await axios.post(
				`${serverUrl}/face/match`,
				{ embedding }
			);

			setResults(matchData);

		} catch (error) {
			console.error("Processing error:", error);
			setError(error.message || "Something went wrong");
			setStatus("error");
		} finally {
			if (status === "processing") setStatus("done");
		}
	};

	return (
		<div className="w-full flex flex-col items-center gap-6">
			{/* — drag & drop / click zone — */}
			<div
				onDrop={onDrop}
				onDragOver={onDragOver}
				className={`
			relative flex items-center justify-center
			w-full max-w-xs h-48 border-2 border-dashed rounded-lg
			${localPreview ? "border-transparent" : "border-neutral-300"}
			${!localPreview ? "hover:border-indigo-400" : ""}
			bg-gray-50 dark:bg-gray-700 transition-colors
		  `}
			>
				{!localPreview ? (
					<>
						<input
							ref={fileInputRef}
							type="file"
							accept="image/*"
							className="hidden"
							onChange={onFileChange}
						/>
						<button
							onClick={() => fileInputRef.current.click()}
							className="
				  px-4 py-2 rounded-md
				  bg-indigo-500 hover:bg-indigo-600
				  text-white font-medium
				  transition-colors
				"
						>
							Select or Drop Image
						</button>
					</>
				) : (
					<img
						src={uploadUrl || localPreview}
						alt="preview"
						className="absolute inset-0 w-full h-full object-cover rounded-lg"
					/>
				)}
			</div>

			{/* — instructions / button — */}
			{status === "idle" && (
				<p className="text-sm text-gray-500 dark:text-gray-400">
					Upload an image to detect faces
				</p>
			)}
			{status === "ready" && (
				<button
					onClick={processImage}
					className="btn btn-primary w-full max-w-xs flex justify-center"
				>
					{status === "processing" ? (
						<FaSpinner className="animate-spin" />
					) : (
						"Process Image"
					)}
				</button>
			)}

			{/* — error message — */}
			{error && <p className="text-sm text-red-500">{error}</p>}

			{/* — results grid — */}
			{results.length > 0 && (
				<div className="w-full flex flex-col items-center gap-4">
					<h3 className="text-lg font-semibold">Select an Actor:</h3>
					<div className="grid grid-cols-2 sm:grid-cols-3 gap-4 w-full">
						{results.map((actor) => (
							<div
								key={actor.nconst}
								onClick={() => onActorSelect(actor)}
								className="
					cursor-pointer flex flex-col items-center
					p-2 bg-white dark:bg-gray-800 rounded-lg shadow
					hover:shadow-lg transition-shadow
				  "
							>
								<p className="text-center font-medium">
									{actor.primaryName}
								</p>
								{actor.path && (
									<img
										src={actor.path}
										alt={actor.primaryName}
										className="w-full h-32 object-cover rounded-lg mt-2"
									/>
								)}
							</div>
						))}
					</div>
				</div>
			)}
		</div>
	);
};

export default ActorSelector;