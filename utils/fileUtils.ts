
import { Part } from '@google/genai';

function fileToB64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = reader.result as string;
            // remove the data:mime/type;base64, prefix
            resolve(result.split(',')[1]);
        };
        reader.onerror = (error) => reject(error);
    });
}

export async function fileToGenerativePart(file: File): Promise<Part> {
    const base64 = await fileToB64(file);
    return {
        inlineData: {
            mimeType: file.type,
            data: base64,
        },
    };
}
