import React, { useState, useRef } from 'react';
import { Send, Paperclip, Image as ImageIcon, X } from 'lucide-react';
import { uploadFile } from '../services/api';

export default function MessageInput({ onSendMessage, onTypingStart, onTypingStop }) {
    const [text, setText] = useState('');
    const [mediaUrl, setMediaUrl] = useState('');
    const [mediaType, setMediaType] = useState('text');
    const [uploading, setUploading] = useState(false);
    const typingTimeoutRef = useRef(null);
    const fileInputRef = useRef(null);

    const handleInputChange = (e) => {
        setText(e.target.value);
        if (onTypingStart) {
            onTypingStart();
        }

        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        typingTimeoutRef.current = setTimeout(() => {
            if (onTypingStop) {
                onTypingStop();
            }
        }, 1500);
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            setUploading(true);
            const res = await uploadFile(file);
            setMediaUrl(res.url);
            setMediaType(file.type.startsWith('image/') ? 'image' : 'file');
        } catch (err) {
            alert('File upload failed: ' + err.message);
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if ((!text.trim() && !mediaUrl) || uploading) return;

        onSendMessage({
            message_text: text.trim(),
            media_url: mediaUrl || null,
            message_type: mediaUrl ? mediaType : 'text'
        });

        setText('');
        setMediaUrl('');
        setMediaType('text');
        if (onTypingStop) onTypingStop();
    };

    return (
        <div className="message-input-bar">
            {mediaUrl && (
                <div style={{ position: 'relative', display: 'inline-block', marginBottom: '8px' }}>
                    {mediaType === 'image' ? (
                        <img src={mediaUrl} alt="Preview" style={{ height: '60px', borderRadius: '8px' }} />
                    ) : (
                        <div style={{ padding: '6px 12px', background: 'var(--bg-tertiary)', borderRadius: '8px', fontSize: '0.85rem' }}>
                            Attached File
                        </div>
                    )}
                    <button 
                        onClick={() => setMediaUrl('')}
                        style={{ position: 'absolute', top: '-6px', right: '-6px', background: 'var(--danger-color)', color: 'white', border: 'none', borderRadius: '50%', width: '18px', height: '18px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                        <X size={12} />
                    </button>
                </div>
            )}

            <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    style={{ display: 'none' }} 
                />
                <button 
                    type="button" 
                    className="btn-icon" 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    title="Attach File or Image"
                >
                    <Paperclip size={20} />
                </button>

                <div className="input-box">
                    <input
                        type="text"
                        className="input-field"
                        placeholder={uploading ? 'Uploading media...' : 'Type a message...'}
                        value={text}
                        onChange={handleInputChange}
                        disabled={uploading}
                    />
                </div>

                <button type="submit" className="btn-send" disabled={uploading || (!text.trim() && !mediaUrl)}>
                    <Send size={18} />
                </button>
            </form>
        </div>
    );
}
