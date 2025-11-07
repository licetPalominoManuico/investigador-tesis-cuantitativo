
import React from 'react';
import { FileIcon, XIcon } from './Icons';

interface FilePreviewProps {
    file: File;
    onRemove: (file: File) => void;
}

export const FilePreview: React.FC<FilePreviewProps> = ({ file, onRemove }) => {
    return (
        <div className="flex items-center gap-2 bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 text-sm font-medium px-3 py-1.5 rounded-full">
            <FileIcon className="h-4 w-4" />
            <span>{file.name}</span>
            <button onClick={() => onRemove(file)} className="text-blue-600 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-100">
                <XIcon className="h-4 w-4" />
            </button>
        </div>
    );
};
