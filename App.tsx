import React, { useState, useCallback } from 'react';
import { Mode, CreateFunction, EditFunction, FunctionCardProps } from './types';
import { generateImage, editImage } from './services/geminiService';

// To avoid re-rendering issues, define helper components at the top level.
const FunctionCard: React.FC<FunctionCardProps> = ({ id, icon, name, isActive, onClick }) => (
  <div
    data-function={id}
    className={`function-card flex flex-col items-center justify-center p-4 rounded-lg cursor-pointer transition-all duration-300 ${isActive ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-700 hover:bg-gray-600'}`}
    onClick={onClick}
  >
    <div className="text-2xl mb-2">{icon}</div>
    <div className="text-sm font-medium">{name}</div>
  </div>
);

interface ImageUploadAreaProps {
  id: string;
  previewId: string;
  title: string;
  imageFile: File | null;
  onImageSelect: (file: File) => void;
}

const DualImageUploadArea: React.FC<ImageUploadAreaProps> = ({ id, previewId, title, imageFile, onImageSelect }) => {
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            onImageSelect(e.target.files[0]);
        }
    };

    const imageUrl = imageFile ? URL.createObjectURL(imageFile) : '';

    return (
        <div className="upload-area-dual relative w-full h-32 bg-gray-700 rounded-lg flex flex-col items-center justify-center cursor-pointer border-2 border-dashed border-gray-500 hover:border-blue-500 transition-colors" onClick={() => document.getElementById(id)?.click()}>
            {!imageFile ? (
                <>
                    <div className="text-2xl text-gray-400">📁</div>
                    <p className="font-semibold mt-1">{title}</p>
                    <p className="upload-text text-xs text-gray-400">Clique para selecionar</p>
                </>
            ) : (
                <img id={previewId} src={imageUrl} alt="Preview" className="image-preview absolute inset-0 w-full h-full object-cover rounded-lg" />
            )}
            <input type="file" id={id} accept="image/*" className="hidden" onChange={handleFileChange} />
        </div>
    );
};

const App: React.FC = () => {
    const [mode, setMode] = useState<Mode>(Mode.Create);
    const [activeCreateFunction, setActiveCreateFunction] = useState<CreateFunction>(CreateFunction.Free);
    const [activeEditFunction, setActiveEditFunction] = useState<EditFunction>(EditFunction.AddRemove);
    const [prompt, setPrompt] = useState<string>('');
    const [aspectRatio, setAspectRatio] = useState<string>('1:1');
    const [imageFile1, setImageFile1] = useState<File | null>(null);
    const [imageFile2, setImageFile2] = useState<File | null>(null);
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);

    const isTwoImageMode = mode === Mode.Edit && activeEditFunction === EditFunction.Compose;
    
    const createFunctions: Omit<FunctionCardProps, 'isActive' | 'onClick'>[] = [
        { id: CreateFunction.Free, icon: '✨', name: 'Prompt' },
        { id: CreateFunction.Sticker, icon: '🏷️', name: 'Adesivos' },
        { id: CreateFunction.Text, icon: '📝', name: 'Logo' },
        { id: CreateFunction.Comic, icon: '💭', name: 'HQ' },
        { id: CreateFunction.UltraRealistic, icon: '📸', name: 'Ultra Realista' },
    ];
    
    const editFunctions: Omit<FunctionCardProps, 'isActive' | 'onClick'>[] = [
        { id: EditFunction.AddRemove, icon: '➕', name: 'Adicionar' },
        { id: EditFunction.Retouch, icon: '🎯', name: 'Retoque' },
        { id: EditFunction.Style, icon: '🎨', name: 'Estilo' },
        { id: EditFunction.Compose, icon: '🖼️', name: 'Unir', requiresTwo: true },
    ];

    const aspectRatios = [
        { value: '1:1', label: 'Quadrado' },
        { value: '16:9', label: 'Paisagem' },
        { value: '9:16', label: 'Retrato' },
        { value: '4:3', label: 'Padrão' },
        { value: '3:4', label: 'Vertical' },
    ];

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'image1' | 'image2') => {
        if (e.target.files && e.target.files[0]) {
            if(target === 'image1') setImageFile1(e.target.files[0]);
            if(target === 'image2') setImageFile2(e.target.files[0]);
        }
    };

    const resetState = () => {
      setPrompt('');
      setImageFile1(null);
      setImageFile2(null);
      setGeneratedImage(null);
      setError(null);
      setMode(Mode.Create);
      setActiveCreateFunction(CreateFunction.Free);
      setActiveEditFunction(EditFunction.AddRemove);
      setIsMobileModalOpen(false);
    };

    const handleGenerate = async () => {
        if (isLoading) return;
        
        setError(null);
        setIsLoading(true);
        setGeneratedImage(null);

        try {
            let result: string;
            if (mode === Mode.Create) {
                if (!prompt.trim()) {
                    throw new Error("A descrição não pode estar vazia.");
                }
                result = await generateImage(prompt, activeCreateFunction, aspectRatio);
            } else { // Edit mode
                if (!prompt.trim()) {
                    throw new Error("A descrição para edição não pode estar vazia.");
                }
                if (!imageFile1) {
                    throw new Error("Por favor, envie uma imagem para editar.");
                }
                if (activeEditFunction === EditFunction.Compose && !imageFile2) {
                    throw new Error("Por favor, envie a segunda imagem para unir.");
                }
                result = await editImage(prompt, activeEditFunction, imageFile1, imageFile2 || undefined);
            }
            setGeneratedImage(result);
            if(window.innerWidth < 768) { // md breakpoint in tailwind
                setIsMobileModalOpen(true);
            }
        } catch (err: any) {
            setError(err.message || 'Ocorreu um erro desconhecido.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const mainContentClasses = isMobileModalOpen ? 'hidden' : 'flex';

    return (
        <>
            <div className={`container mx-auto p-4 md:flex h-screen max-h-screen gap-4 ${mainContentClasses}`}>
                {/* LEFT PANEL */}
                <div className="left-panel w-full md:w-1/3 bg-gray-800 rounded-lg p-6 flex flex-col overflow-y-auto">
                    <header>
                        <h1 className="panel-title text-2xl font-bold text-white">🎨 AI Image Studio</h1>
                        <p className="panel-subtitle text-sm text-gray-400">Gerador profissional de imagens</p>
                    </header>
                    
                    <div className="prompt-section mt-6">
                        <div className="section-title text-base font-semibold mb-2 text-gray-200">💭 Descreva sua ideia</div>
                        <textarea
                            id="prompt"
                            className="prompt-input w-full h-24 bg-gray-700 rounded-md p-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
                            placeholder="Descreva a imagem que você deseja criar..."
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                        />
                    </div>
                    
                    <div className="mode-toggle mt-6 grid grid-cols-2 gap-2 bg-gray-900 p-1 rounded-md">
                        <button className={`mode-btn py-2 rounded transition-colors duration-300 ${mode === Mode.Create ? 'bg-blue-600 text-white' : 'hover:bg-gray-700'}`} data-mode="create" onClick={() => setMode(Mode.Create)}>Criar</button>
                        <button className={`mode-btn py-2 rounded transition-colors duration-300 ${mode === Mode.Edit ? 'bg-blue-600 text-white' : 'hover:bg-gray-700'}`} data-mode="edit" onClick={() => setMode(Mode.Edit)}>Editar</button>
                    </div>

                    {mode === Mode.Create && (
                        <>
                            <div id="createFunctions" className="functions-section mt-6">
                                <div className="functions-grid grid grid-cols-2 sm:grid-cols-3 gap-3">
                                    {createFunctions.map(func => (
                                        <FunctionCard key={func.id} {...func} isActive={activeCreateFunction === func.id} onClick={() => setActiveCreateFunction(func.id as CreateFunction)} />
                                    ))}
                                </div>
                            </div>

                            <div className="aspect-ratio-section mt-6">
                                <div className="section-title text-base font-semibold mb-2 text-gray-200">📐 Proporção da Imagem</div>
                                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                                    {aspectRatios.map(ar => (
                                        <button
                                            key={ar.value}
                                            onClick={() => setAspectRatio(ar.value)}
                                            className={`aspect-ratio-btn py-2 px-1 rounded transition-colors duration-300 text-sm ${aspectRatio === ar.value ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}
                                        >
                                            <div className="font-semibold">{ar.value}</div>
                                            <div className="text-xs text-gray-300">{ar.label}</div>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                    
                    {mode === Mode.Edit && !isTwoImageMode && (
                        <div id="editFunctions" className="functions-section mt-6">
                             <div className="functions-grid grid grid-cols-2 md:grid-cols-4 gap-3">
                                {editFunctions.map(func => (
                                    <FunctionCard key={func.id} {...func} isActive={activeEditFunction === func.id} onClick={() => setActiveEditFunction(func.id as EditFunction)} />
                                ))}
                            </div>
                        </div>
                    )}
                    
                     {isTwoImageMode && (
                        <div id="twoImagesSection" className="functions-section mt-6 flex flex-col gap-4">
                            <div className="section-title text-base font-semibold text-gray-200">📸 Duas Imagens Necessárias</div>
                            <DualImageUploadArea id="imageUpload1" previewId="imagePreview1" title="Primeira Imagem" imageFile={imageFile1} onImageSelect={(file) => setImageFile1(file)} />
                            <DualImageUploadArea id="imageUpload2" previewId="imagePreview2" title="Segunda Imagem" imageFile={imageFile2} onImageSelect={(file) => setImageFile2(file)} />
                            <button className="back-btn self-start text-blue-400 hover:text-blue-300 transition-colors" onClick={() => setActiveEditFunction(EditFunction.AddRemove)}>← Voltar para Edição</button>
                        </div>
                    )}
                    
                    <div className="dynamic-content mt-6">
                        {mode === Mode.Edit && !isTwoImageMode && (
                            <div id="uploadArea" className="upload-area relative w-full h-32 bg-gray-700 rounded-lg flex flex-col items-center justify-center cursor-pointer border-2 border-dashed border-gray-500 hover:border-blue-500 transition-colors" onClick={() => document.getElementById('imageUpload')?.click()}>
                                {!imageFile1 ? (
                                    <>
                                        <div className="text-3xl text-gray-400">📁</div>
                                        <p className="font-semibold mt-2">Clique ou arraste uma imagem</p>
                                        <p className="upload-text text-xs text-gray-400">PNG, JPG, WebP (máx. 10MB)</p>
                                    </>
                                ) : (
                                    <img id="imagePreview" src={URL.createObjectURL(imageFile1)} alt="Preview" className="image-preview absolute inset-0 w-full h-full object-cover rounded-lg" />
                                )}
                                <input type="file" id="imageUpload" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, 'image1')} />
                            </div>
                        )}
                    </div>

                    <div className="mt-auto pt-6">
                        {error && <div className="text-red-400 text-center mb-4">{error}</div>}
                        <button id="generateBtn" className="generate-btn w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed" onClick={handleGenerate} disabled={isLoading}>
                             {isLoading ? <div className="spinner w-6 h-6 border-4 border-t-transparent border-white rounded-full animate-spin"></div> : <span className="btn-text">🚀 Gerar Imagem</span>}
                        </button>
                    </div>
                </div>

                {/* RIGHT PANEL */}
                <div className="right-panel w-full md:w-2/3 bg-gray-800 rounded-lg p-6 flex items-center justify-center relative hidden md:flex">
                    {!generatedImage && !isLoading && (
                        <div id="resultPlaceholder" className="result-placeholder text-center text-gray-500">
                            <div className="result-placeholder-icon text-6xl">🎨</div>
                            <div className="mt-4 text-lg">Sua obra de arte aparecerá aqui</div>
                        </div>
                    )}
                    {isLoading && (
                         <div id="loadingContainer" className="loading-container text-center text-white">
                            <div className="loading-spinner w-16 h-16 border-8 border-t-transparent border-blue-500 rounded-full animate-spin mx-auto"></div>
                            <div className="loading-text mt-4 text-lg">Gerando sua imagem...</div>
                        </div>
                    )}
                    {generatedImage && !isLoading && (
                        <div id="imageContainer" className="image-container w-full h-full relative">
                            <img id="generatedImage" src={generatedImage} alt="Generated Art" className="generated-image w-full h-full object-contain rounded-md"/>
                            <div className="image-actions absolute top-4 right-4 flex gap-2">
                                <button className="action-btn bg-gray-900 bg-opacity-70 text-white p-2 rounded-full hover:bg-opacity-100 transition" title="Editar" onClick={() => { setMode(Mode.Edit); if (generatedImage) fetch(generatedImage).then(r => r.blob()).then(blob => setImageFile1(new File([blob], "edited.png", { type: "image/png" }))) }}>✏️</button>
                                <a href={generatedImage} download="ai-image.png" className="action-btn bg-gray-900 bg-opacity-70 text-white p-2 rounded-full hover:bg-opacity-100 transition" title="Download">💾</a>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* MOBILE MODAL */}
            {isMobileModalOpen && generatedImage && (
                <div id="mobileModal" className="mobile-modal fixed inset-0 bg-gray-900 z-50 flex flex-col p-4">
                    <div className="modal-content flex-grow flex items-center justify-center">
                        <img id="modalImage" src={generatedImage} alt="Generated Art" className="modal-image max-w-full max-h-full object-contain rounded-lg"/>
                    </div>
                    <div className="modal-actions grid grid-cols-3 gap-3 mt-4">
                        <button className="modal-btn edit bg-gray-700 text-white p-3 rounded-lg flex flex-col items-center justify-center" onClick={() => { setIsMobileModalOpen(false); setMode(Mode.Edit); if(generatedImage) fetch(generatedImage).then(r => r.blob()).then(blob => setImageFile1(new File([blob], "edited.png", {type: "image/png"}))) }}>✏️<span className="text-xs mt-1">Editar</span></button>
                        <a href={generatedImage} download="ai-image.png" className="modal-btn download bg-blue-600 text-white p-3 rounded-lg flex flex-col items-center justify-center text-center">💾<span className="text-xs mt-1">Salvar</span></a>
                        <button className="modal-btn new bg-gray-700 text-white p-3 rounded-lg flex flex-col items-center justify-center" onClick={resetState}>✨<span className="text-xs mt-1">Nova Imagem</span></button>
                    </div>
                </div>
            )}
        </>
    );
};

export default App;