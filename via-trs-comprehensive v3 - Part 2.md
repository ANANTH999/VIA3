# Visual Intelligence Architect (VIA)
## Technical Requirements Specification (TRS) v2.0 — Part 2

---

## 13. Integration Specifications

### 13.1 LLM Provider Integrations

```python
# integrations/llm_providers.py
from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional
import httpx
import openai
import anthropic

class LLMProvider(ABC):
    """Base class for LLM provider integrations"""
    
    @abstractmethod
    async def complete(
        self,
        messages: List[Dict[str, str]],
        **kwargs
    ) -> Dict[str, Any]:
        """Execute completion request"""
        pass
        
    @abstractmethod
    async def embed(
        self,
        texts: List[str],
        **kwargs
    ) -> List[List[float]]:
        """Generate embeddings"""
        pass
        
    @abstractmethod
    def validate_api_key(self, api_key: str) -> bool:
        """Validate API key format"""
        pass

class OpenAIProvider(LLMProvider):
    """OpenAI API integration"""
    
    def __init__(self):
        self.models = {
            "gpt-4": {"max_tokens": 128000, "supports_vision": True},
            "gpt-4-turbo": {"max_tokens": 128000, "supports_vision": True},
            "gpt-3.5-turbo": {"max_tokens": 16384, "supports_vision": False}
        }
        
    async def complete(
        self,
        messages: List[Dict[str, str]],
        api_key: str,
        model: str = "gpt-4",
        **kwargs
    ) -> Dict[str, Any]:
        """Execute OpenAI completion"""
        
        client = openai.AsyncOpenAI(api_key=api_key)
        
        try:
            response = await client.chat.completions.create(
                model=model,
                messages=messages,
                **kwargs
            )
            
            return {
                "content": response.choices[0].message.content,
                "usage": {
                    "prompt_tokens": response.usage.prompt_tokens,
                    "completion_tokens": response.usage.completion_tokens,
                    "total_tokens": response.usage.total_tokens
                },
                "model": model
            }
            
        except openai.AuthenticationError:
            raise ValueError("Invalid API key")
        except openai.RateLimitError:
            raise Exception("Rate limit exceeded")
            
    async def embed(
        self,
        texts: List[str],
        api_key: str,
        model: str = "text-embedding-ada-002"
    ) -> List[List[float]]:
        """Generate embeddings using OpenAI"""
        
        client = openai.AsyncOpenAI(api_key=api_key)
        
        response = await client.embeddings.create(
            model=model,
            input=texts
        )
        
        return [item.embedding for item in response.data]
        
    def validate_api_key(self, api_key: str) -> bool:
        """Validate OpenAI API key format"""
        return api_key.startswith("sk-") and len(api_key) > 20

class AnthropicProvider(LLMProvider):
    """Anthropic Claude API integration"""
    
    def __init__(self):
        self.models = {
            "claude-3-opus-20240229": {"max_tokens": 200000, "supports_vision": True},
            "claude-3-sonnet-20240229": {"max_tokens": 200000, "supports_vision": True},
            "claude-3-haiku-20240307": {"max_tokens": 200000, "supports_vision": True}
        }
        
    async def complete(
        self,
        messages: List[Dict[str, str]],
        api_key: str,
        model: str = "claude-3-opus-20240229",
        **kwargs
    ) -> Dict[str, Any]:
        """Execute Anthropic completion"""
        
        client = anthropic.AsyncAnthropic(api_key=api_key)
        
        # Convert messages to Anthropic format
        system_message = None
        user_messages = []
        
        for msg in messages:
            if msg["role"] == "system":
                system_message = msg["content"]
            else:
                user_messages.append(msg)
                
        response = await client.messages.create(
            model=model,
            system=system_message,
            messages=user_messages,
            max_tokens=kwargs.get("max_tokens", 4096)
        )
        
        return {
            "content": response.content[0].text,
            "usage": {
                "prompt_tokens": response.usage.input_tokens,
                "completion_tokens": response.usage.output_tokens,
                "total_tokens": response.usage.input_tokens + response.usage.output_tokens
            },
            "model": model
        }
        
    async def embed(
        self,
        texts: List[str],
        api_key: str,
        **kwargs
    ) -> List[List[float]]:
        """Anthropic doesn't provide embeddings - use alternative"""
        raise NotImplementedError("Use OpenAI or HuggingFace for embeddings")
        
    def validate_api_key(self, api_key: str) -> bool:
        """Validate Anthropic API key format"""
        return len(api_key) > 20  # Anthropic uses longer keys

class HuggingFaceProvider(LLMProvider):
    """HuggingFace API integration"""
    
    async def complete(
        self,
        messages: List[Dict[str, str]],
        api_key: str,
        model: str,
        **kwargs
    ) -> Dict[str, Any]:
        """Execute HuggingFace completion"""
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json"
        }
        
        # Convert messages to prompt
        prompt = self._messages_to_prompt(messages, model)
        
        payload = {
            "inputs": prompt,
            "parameters": {
                "max_new_tokens": kwargs.get("max_tokens", 1024),
                "temperature": kwargs.get("temperature", 0.7),
                "top_p": kwargs.get("top_p", 0.95),
                "do_sample": True
            }
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"https://api-inference.huggingface.co/models/{model}",
                headers=headers,
                json=payload,
                timeout=60.0
            )
            
            if response.status_code == 401:
                raise ValueError("Invalid API key")
            elif response.status_code == 429:
                raise Exception("Rate limit exceeded")
                
            result = response.json()
            
            # Extract generated text
            generated = result[0]["generated_text"]
            # Remove the prompt from the response
            completion = generated[len(prompt):].strip()
            
            # Estimate token usage
            prompt_tokens = len(prompt.split()) * 1.3
            completion_tokens = len(completion.split()) * 1.3
            
            return {
                "content": completion,
                "usage": {
                    "prompt_tokens": int(prompt_tokens),
                    "completion_tokens": int(completion_tokens),
                    "total_tokens": int(prompt_tokens + completion_tokens)
                },
                "model": model
            }
            
    def _messages_to_prompt(
        self,
        messages: List[Dict[str, str]],
        model: str
    ) -> str:
        """Convert messages to model-specific prompt format"""
        
        # Model-specific formatting
        if "llama" in model.lower():
            # Llama format
            prompt = ""
            for msg in messages:
                if msg["role"] == "system":
                    prompt += f"<<SYS>>\n{msg['content']}\n<</SYS>>\n\n"
                elif msg["role"] == "user":
                    prompt += f"[INST] {msg['content']} [/INST]"
                elif msg["role"] == "assistant":
                    prompt += f" {msg['content']} "
            return prompt
            
        elif "mistral" in model.lower() or "mixtral" in model.lower():
            # Mistral format
            prompt = ""
            for msg in messages:
                if msg["role"] == "user":
                    prompt += f"[INST] {msg['content']} [/INST]"
                elif msg["role"] == "assistant":
                    prompt += f" {msg['content']} "
            return prompt
            
        else:
            # Generic format
            prompt = ""
            for msg in messages:
                prompt += f"{msg['role']}: {msg['content']}\n"
            prompt += "assistant: "
            return prompt

class LocalLLMProvider(LLMProvider):
    """Local LLM integration (Ollama, vLLM, etc.)"""
    
    def __init__(self, endpoint: str = "http://localhost:11434"):
        self.endpoint = endpoint
        
    async def complete(
        self,
        messages: List[Dict[str, str]],
        model: str = "llama2",
        **kwargs
    ) -> Dict[str, Any]:
        """Execute local LLM completion"""
        
        # Ollama format
        payload = {
            "model": model,
            "messages": messages,
            "stream": False,
            "options": {
                "temperature": kwargs.get("temperature", 0.7),
                "num_predict": kwargs.get("max_tokens", 1024)
            }
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{self.endpoint}/api/chat",
                json=payload,
                timeout=120.0  # Longer timeout for local models
            )
            
            if response.status_code != 200:
                raise Exception(f"Local LLM error: {response.text}")
                
            result = response.json()
            
            return {
                "content": result["message"]["content"],
                "usage": {
                    "prompt_tokens": result.get("prompt_eval_count", 0),
                    "completion_tokens": result.get("eval_count", 0),
                    "total_tokens": result.get("prompt_eval_count", 0) + result.get("eval_count", 0)
                },
                "model": model
            }
            
    async def embed(
        self,
        texts: List[str],
        model: str = "all-minilm"
    ) -> List[List[float]]:
        """Generate embeddings using local model"""
        
        embeddings = []
        
        for text in texts:
            payload = {
                "model": model,
                "prompt": text
            }
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.endpoint}/api/embeddings",
                    json=payload
                )
                
                result = response.json()
                embeddings.append(result["embedding"])
                
        return embeddings
        
    def validate_api_key(self, api_key: str) -> bool:
        """No API key needed for local models"""
        return True

# Provider factory
PROVIDERS = {
    "openai": OpenAIProvider(),
    "anthropic": AnthropicProvider(),
    "huggingface": HuggingFaceProvider(),
    "together": HuggingFaceProvider(),  # Uses same API format
    "local": LocalLLMProvider(),
    "custom": None  # Will be initialized with custom endpoint
}

def get_provider(provider_name: str, custom_endpoint: Optional[str] = None) -> LLMProvider:
    """Get LLM provider instance"""
    
    if provider_name == "custom" and custom_endpoint:
        return LocalLLMProvider(custom_endpoint)
        
    provider = PROVIDERS.get(provider_name)
    if not provider:
        raise ValueError(f"Unknown provider: {provider_name}")
        
    return provider
```

### 13.2 Export Integrations

```python
# integrations/export_providers.py
from typing import Dict, Any, List, Optional
import io
from datetime import datetime

class GoogleDriveExporter:
    """Export to Google Drive"""
    
    async def export(
        self,
        content: bytes,
        filename: str,
        mime_type: str,
        folder_id: Optional[str] = None,
        access_token: str = None
    ) -> Dict[str, Any]:
        """Export file to Google Drive"""
        
        from googleapiclient.discovery import build
        from googleapiclient.http import MediaIoBaseUpload
        from google.oauth2.credentials import Credentials
        
        # Build credentials
        creds = Credentials(token=access_token)
        service = build('drive', 'v3', credentials=creds)
        
        # File metadata
        file_metadata = {
            'name': filename,
            'mimeType': mime_type
        }
        
        if folder_id:
            file_metadata['parents'] = [folder_id]
            
        # Upload file
        media = MediaIoBaseUpload(
            io.BytesIO(content),
            mimetype=mime_type,
            resumable=True
        )
        
        file = service.files().create(
            body=file_metadata,
            media_body=media,
            fields='id,webViewLink,webContentLink'
        ).execute()
        
        return {
            'file_id': file['id'],
            'view_url': file['webViewLink'],
            'download_url': file.get('webContentLink')
        }

class MicrosoftExporter:
    """Export to Microsoft OneDrive/SharePoint"""
    
    async def export_to_onedrive(
        self,
        content: bytes,
        filename: str,
        folder_path: str = "/",
        access_token: str = None
    ) -> Dict[str, Any]:
        """Export file to OneDrive"""
        
        import httpx
        
        # Microsoft Graph API endpoint
        upload_url = f"https://graph.microsoft.com/v1.0/me/drive/root:{folder_path}/{filename}:/content"
        
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/octet-stream"
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.put(
                upload_url,
                headers=headers,
                content=content,
                timeout=300.0  # 5 minutes for large files
            )
            
            if response.status_code == 401:
                raise ValueError("Invalid or expired access token")
                
            result = response.json()
            
            return {
                'file_id': result['id'],
                'view_url': result['webUrl'],
                'download_url': result['@microsoft.graph.downloadUrl']
            }

class DropboxExporter:
    """Export to Dropbox"""
    
    async def export(
        self,
        content: bytes,
        filename: str,
        folder_path: str = "/",
        access_token: str = None
    ) -> Dict[str, Any]:
        """Export file to Dropbox"""
        
        import dropbox
        from dropbox.files import WriteMode
        
        dbx = dropbox.Dropbox(access_token)
        
        # Upload file
        path = f"{folder_path}/{filename}".replace("//", "/")
        
        try:
            metadata = dbx.files_upload(
                content,
                path,
                mode=WriteMode.add,
                autorename=True
            )
            
            # Create shared link
            try:
                shared_link = dbx.sharing_create_shared_link_with_settings(path)
                view_url = shared_link.url
            except dropbox.exceptions.ApiError:
                # Link might already exist
                links = dbx.sharing_list_shared_links(path=path)
                view_url = links.links[0].url if links.links else None
                
            return {
                'file_id': metadata.id,
                'path': metadata.path_display,
                'view_url': view_url
            }
            
        except dropbox.exceptions.AuthError:
            raise ValueError("Invalid or expired access token")

class SlackExporter:
    """Export to Slack"""
    
    async def export_message(
        self,
        content: str,
        channel: str,
        access_token: str,
        attachments: Optional[List[Dict]] = None
    ) -> Dict[str, Any]:
        """Send content as Slack message"""
        
        import httpx
        
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "channel": channel,
            "text": content[:3000],  # Slack limit
            "attachments": attachments or []
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://slack.com/api/chat.postMessage",
                headers=headers,
                json=payload
            )
            
            result = response.json()
            
            if not result.get("ok"):
                raise Exception(f"Slack error: {result.get('error')}")
                
            return {
                "message_ts": result["ts"],
                "channel": result["channel"]
            }
            
    async def export_file(
        self,
        content: bytes,
        filename: str,
        channel: str,
        access_token: str,
        initial_comment: Optional[str] = None
    ) -> Dict[str, Any]:
        """Upload file to Slack"""
        
        import httpx
        
        headers = {
            "Authorization": f"Bearer {access_token}"
        }
        
        files = {
            'file': (filename, content)
        }
        
        data = {
            'channels': channel,
            'initial_comment': initial_comment or f"Exported from VIA: {filename}"
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://slack.com/api/files.upload",
                headers=headers,
                files=files,
                data=data
            )
            
            result = response.json()
            
            if not result.get("ok"):
                raise Exception(f"Slack error: {result.get('error')}")
                
            return {
                "file_id": result["file"]["id"],
                "permalink": result["file"]["permalink"]
            }

class EmailExporter:
    """Export via email using SendGrid"""
    
    def __init__(self, sendgrid_api_key: str):
        self.api_key = sendgrid_api_key
        
    async def send_export(
        self,
        to_email: str,
        subject: str,
        content: str,
        attachments: List[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """Send export via email"""
        
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail, Attachment, FileContent, FileName, FileType
        
        message = Mail(
            from_email='exports@via-app.com',
            to_emails=to_email,
            subject=subject,
            html_content=content
        )
        
        # Add attachments
        if attachments:
            for att in attachments:
                attachment = Attachment(
                    FileContent(att['content']),
                    FileName(att['filename']),
                    FileType(att['mime_type'])
                )
                message.add_attachment(attachment)
                
        try:
            sg = SendGridAPIClient(self.api_key)
            response = sg.send(message)
            
            return {
                "status": "sent",
                "message_id": response.headers.get('X-Message-Id')
            }
            
        except Exception as e:
            raise Exception(f"Email send failed: {str(e)}")
```

### 13.3 Third-Party Service Integrations

```python
# integrations/third_party.py

class MiroIntegration:
    """Integration with Miro for visual collaboration"""
    
    async def create_board(
        self,
        title: str,
        content: Dict[str, Any],
        access_token: str
    ) -> Dict[str, Any]:
        """Create Miro board from VIA content"""
        
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        
        # Create board
        board_data = {
            "name": title,
            "description": f"Created by VIA on {datetime.now().isoformat()}"
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.miro.com/v2/boards",
                headers=headers,
                json=board_data
            )
            
            board = response.json()
            board_id = board["id"]
            
            # Add content as widgets
            await self._add_content_to_board(
                board_id,
                content,
                headers
            )
            
            return {
                "board_id": board_id,
                "view_url": board["viewLink"],
                "edit_url": board["editLink"]
            }
            
    async def _add_content_to_board(
        self,
        board_id: str,
        content: Dict[str, Any],
        headers: Dict[str, str]
    ):
        """Add VIA content as Miro widgets"""
        
        x_position = 0
        y_position = 0
        
        for slide in content.get("slides", []):
            # Create frame for slide
            frame_data = {
                "type": "frame",
                "data": {
                    "title": slide.get("title", ""),
                    "x": x_position,
                    "y": y_position,
                    "width": 800,
                    "height": 600
                }
            }
            
            # Add sticky notes for content
            for i, point in enumerate(slide.get("bullet_points", [])):
                sticky_data = {
                    "type": "sticky_note",
                    "data": {
                        "content": point,
                        "x": x_position + 100 + (i % 3) * 250,
                        "y": y_position + 100 + (i // 3) * 150
                    }
                }
                
                await self._create_widget(board_id, sticky_data, headers)
                
            x_position += 1000

class NotionIntegration:
    """Integration with Notion for knowledge management"""
    
    async def create_page(
        self,
        parent_id: str,
        title: str,
        content: Dict[str, Any],
        access_token: str
    ) -> Dict[str, Any]:
        """Create Notion page from VIA content"""
        
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
            "Notion-Version": "2022-06-28"
        }
        
        # Convert VIA content to Notion blocks
        blocks = self._convert_to_notion_blocks(content)
        
        page_data = {
            "parent": {"page_id": parent_id},
            "properties": {
                "title": {
                    "title": [{"text": {"content": title}}]
                }
            },
            "children": blocks
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.notion.com/v1/pages",
                headers=headers,
                json=page_data
            )
            
            page = response.json()
            
            return {
                "page_id": page["id"],
                "url": page["url"]
            }
            
    def _convert_to_notion_blocks(
        self,
        content: Dict[str, Any]
    ) -> List[Dict[str, Any]]:
        """Convert VIA content to Notion block format"""
        
        blocks = []
        
        # Add executive summary
        if "executive_summary" in content:
            blocks.append({
                "type": "heading_1",
                "heading_1": {
                    "rich_text": [{"text": {"content": "Executive Summary"}}]
                }
            })
            blocks.append({
                "type": "paragraph",
                "paragraph": {
                    "rich_text": [{"text": {"content": content["executive_summary"]}}]
                }
            })
            
        # Add slides as sections
        for slide in content.get("slides", []):
            # Slide title
            blocks.append({
                "type": "heading_2",
                "heading_2": {
                    "rich_text": [{"text": {"content": slide.get("title", "")}}]
                }
            })
            
            # Slide content
            for point in slide.get("bullet_points", []):
                blocks.append({
                    "type": "bulleted_list_item",
                    "bulleted_list_item": {
                        "rich_text": [{"text": {"content": point}}]
                    }
                })
                
        return blocks

class TeamsIntegration:
    """Integration with Microsoft Teams"""
    
    async def send_to_channel(
        self,
        webhook_url: str,
        title: str,
        content: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Send VIA content to Teams channel"""
        
        # Create adaptive card
        card = {
            "@type": "MessageCard",
            "@context": "https://schema.org/extensions",
            "summary": title,
            "themeColor": "0078D4",
            "sections": []
        }
        
        # Add content sections
        for slide in content.get("slides", []):
            section = {
                "activityTitle": slide.get("title", ""),
                "facts": []
            }
            
            for i, point in enumerate(slide.get("bullet_points", [])):
                section["facts"].append({
                    "name": f"Point {i+1}:",
                    "value": point
                })
                
            card["sections"].append(section)
            
        # Send to webhook
        async with httpx.AsyncClient() as client:
            response = await client.post(
                webhook_url,
                json=card
            )
            
            if response.status_code != 200:
                raise Exception(f"Teams webhook error: {response.text}")
                
            return {
                "status": "sent",
                "timestamp": datetime.utcnow().isoformat()
            }

class ZoomIntegration:
    """Integration with Zoom for workshop facilitation"""
    
    async def create_meeting(
        self,
        workshop: Dict[str, Any],
        access_token: str
    ) -> Dict[str, Any]:
        """Create Zoom meeting for workshop"""
        
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        
        meeting_data = {
            "topic": workshop["title"],
            "type": 2,  # Scheduled meeting
            "start_time": workshop["scheduled_time"],
            "duration": workshop["duration_minutes"],
            "settings": {
                "host_video": True,
                "participant_video": True,
                "join_before_host": False,
                "mute_upon_entry": True,
                "watermark": False,
                "use_pmi": False,
                "approval_type": 0,
                "registration_type": 1,
                "audio": "both",
                "auto_recording": "cloud",
                "breakout_room": {
                    "enable": True,
                    "rooms": workshop.get("breakout_rooms", [])
                }
            }
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.zoom.us/v2/users/me/meetings",
                headers=headers,
                json=meeting_data
            )
            
            meeting = response.json()
            
            return {
                "meeting_id": meeting["id"],
                "join_url": meeting["join_url"],
                "start_url": meeting["start_url"],
                "password": meeting["password"]
            }
```

---

## 14. Testing Strategy

### 14.1 Unit Testing

```python
# tests/test_agents.py
import pytest
from unittest.mock import Mock, AsyncMock, patch
from datetime import datetime

class TestOrchestratorAgent:
    """Test orchestrator agent functionality"""
    
    @pytest.fixture
    def orchestrator(self):
        llm_router = Mock()
        return OrchestratorAgent(llm_router)
        
    @pytest.mark.asyncio
    async def test_task_analysis(self, orchestrator):
        """Test task analysis logic"""
        
        # Mock LLM response
        orchestrator.call_llm = AsyncMock(return_value=json.dumps({
            "task_type": "presentation",
            "required_agents": ["document_analysis", "content_generation"],
            "special_requirements": ["technical_audience"]
        }))
        
        input_data = {
            "type": "presentation",
            "prompt": "Create a technical presentation",
            "files": ["file1.pdf"]
        }
        
        result = await orchestrator._analyze_task(input_data)
        
        assert result["task_type"] == "presentation"
        assert "document_analysis" in result["required_agents"]
        assert orchestrator.call_llm.called
        
    @pytest.mark.asyncio
    async def test_execution_plan_creation(self, orchestrator):
        """Test execution plan generation"""
        
        task_analysis = {
            "type": "presentation",
            "files": ["file1.pdf"]
        }
        
        context = {
            "target_regions": ["US", "EU"]
        }
        
        plan = await orchestrator._create_execution_plan(task_analysis, context)
        
        # Verify plan structure
        assert plan[0]["agent"] == "document_analysis"
        assert plan[-1]["agent"] == "quality_assurance"
        
        # Verify cultural adaptation included
        agent_names = [step["agent"] for step in plan]
        assert "cultural_adaptation" in agent_names
        
    @pytest.mark.asyncio
    async def test_parallel_execution(self, orchestrator):
        """Test parallel agent execution"""
        
        # Create mock agents
        mock_agent1 = Mock()
        mock_agent1.process = AsyncMock(return_value={"result": "agent1"})
        
        mock_agent2 = Mock()
        mock_agent2.process = AsyncMock(return_value={"result": "agent2"})
        
        orchestrator.agents = {
            "agent1": mock_agent1,
            "agent2": mock_agent2
        }
        
        plan = [
            {"agent": "agent1", "parallel": False},
            {"agent": "agent2", "parallel": True}
        ]
        
        results = await orchestrator._execute_plan(plan, {}, {})
        
        # Both agents should be called
        assert mock_agent1.process.called
        assert mock_agent2.process.called

class TestQualityAssuranceAgent:
    """Test quality assurance agent"""
    
    @pytest.fixture
    def qa_agent(self):
        llm_router = Mock()
        return QualityAssuranceAgent(llm_router)
        
    def test_placeholder_detection_regex(self, qa_agent):
        """Test placeholder pattern matching"""
        
        test_cases = [
            ("[Insert company name]", True),
            ("Lorem ipsum dolor sit", True),
            ("test@example.com", True),
            ("Company A", True),
            ("Your Name Here", True),
            ("...", True),
            ("John Doe", True),
            ("Real Company Inc.", False),
            ("Actual content here", False)
        ]
        
        for text, should_match in test_cases:
            found = False
            for pattern in qa_agent.PLACEHOLDER_PATTERNS:
                if re.search(pattern, text, re.IGNORECASE):
                    found = True
                    break
                    
            assert found == should_match, f"Pattern match failed for: {text}"
            
    @pytest.mark.asyncio
    async def test_quality_check_workflow(self, qa_agent):
        """Test complete quality check workflow"""
        
        content = {
            "slides": [
                {
                    "title": "Test Slide",
                    "content": "Real content without placeholders"
                }
            ]
        }
        
        context = {}
        
        # Mock sub-checks
        qa_agent._check_placeholders = AsyncMock(return_value=[])
        qa_agent._verify_sources = AsyncMock(return_value=[])
        qa_agent._check_standards = AsyncMock(return_value=[])
        qa_agent._check_accessibility = AsyncMock(return_value=[])
        qa_agent._verify_data_accuracy = AsyncMock(return_value=[])
        qa_agent._generate_recommendations = AsyncMock(return_value=[])
        
        result = await qa_agent.process(content, context)
        
        assert result["passed"] == True
        assert result["quality_score"] == 1.0
        assert len(result["critical_issues"]) == 0

class TestDocumentAnalysisAgent:
    """Test document analysis agent"""
    
    @pytest.fixture
    def doc_agent(self):
        llm_router = Mock()
        return DocumentAnalysisAgent(llm_router)
        
    @pytest.mark.asyncio
    async def test_pdf_extraction(self, doc_agent):
        """Test PDF content extraction"""
        
        # Mock file loading
        doc_agent._load_file = AsyncMock(return_value=b"fake pdf content")
        
        # Mock PDF extraction
        with patch('fitz.open') as mock_fitz:
            mock_doc = Mock()
            mock_doc.metadata = {"title": "Test PDF"}
            mock_page = Mock()
            mock_page.get_text.return_value = "Page content"
            mock_page.get_images.return_value = []
            mock_doc.__iter__ = Mock(return_value=iter([mock_page]))
            mock_fitz.return_value = mock_doc
            
            result = await doc_agent._extract_pdf(b"fake content")
            
            assert result["text"] == "Page content"
            assert result["metadata"]["title"] == "Test PDF"
            
    @pytest.mark.asyncio
    async def test_entity_extraction(self, doc_agent):
        """Test named entity extraction"""
        
        doc_agent.call_llm = AsyncMock(return_value=json.dumps([
            {"type": "Company", "name": "Acme Corp"},
            {"type": "Framework", "name": "Agile"},
            {"type": "Person", "name": "John Smith"}
        ]))
        
        content = {
            "text": "Acme Corp uses Agile methodology. John Smith is the CEO."
        }
        
        entities = await doc_agent._extract_entities(content)
        
        assert len(entities) == 3
        assert entities[0]["type"] == "Company"
        assert entities[1]["name"] == "Agile"
```

### 14.2 Integration Testing

```python
# tests/test_integration.py
import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine
import asyncio

class TestAPIIntegration:
    """Test API endpoints integration"""
    
    @pytest.fixture
    async def client(self):
        """Create test client"""
        from main import app
        
        async with AsyncClient(app=app, base_url="http://test") as client:
            yield client
            
    @pytest.fixture
    async def auth_headers(self, client):
        """Get authenticated headers"""
        
        # Register test user
        response = await client.post("/api/v1/auth/register", json={
            "email": "test@example.com",
            "password": "testpass123",
            "full_name": "Test User"
        })
        
        # Login
        response = await client.post("/api/v1/auth/login", json={
            "email": "test@example.com",
            "password": "testpass123"
        })
        
        token = response.json()["data"]["access_token"]
        return {"Authorization": f"Bearer {token}"}
        
    @pytest.mark.asyncio
    async def test_content_generation_flow(self, client, auth_headers):
        """Test complete content generation flow"""
        
        # 1. Create project
        response = await client.post(
            "/api/v1/projects",
            headers=auth_headers,
            json={
                "name": "Test Project",
                "type": "presentation"
            }
        )
        
        assert response.status_code == 201
        project_id = response.json()["data"]["id"]
        
        # 2. Upload file
        files = {"file": ("test.txt", b"Test content", "text/plain")}
        response = await client.post(
            "/api/v1/files/upload",
            headers=auth_headers,
            files=files,
            data={"project_id": project_id}
        )
        
        assert response.status_code == 200
        file_id = response.json()["data"]["file_id"]
        
        # 3. Generate content
        response = await client.post(
            "/api/v1/generate/presentation",
            headers=auth_headers,
            json={
                "project_id": project_id,
                "files": [file_id],
                "prompt": "Create a test presentation",
                "settings": {
                    "slide_count": 5,
                    "design_style": "minimal"
                }
            }
        )
        
        assert response.status_code == 200
        session_id = response.json()["data"]["session_id"]
        
        # 4. Poll for completion
        max_attempts = 30
        for _ in range(max_attempts):
            response = await client.get(
                f"/api/v1/sessions/{session_id}/status",
                headers=auth_headers
            )
            
            status = response.json()["data"]["status"]
            if status == "completed":
                break
            elif status == "failed":
                pytest.fail("Generation failed")
                
            await asyncio.sleep(1)
            
        assert status == "completed"
        
    @pytest.mark.asyncio
    async def test_workshop_realtime_flow(self, client, auth_headers):
        """Test workshop real-time functionality"""
        
        # 1. Create workshop
        response = await client.post(
            "/api/v1/workshops",
            headers=auth_headers,
            json={
                "title": "Test Workshop",
                "type": "brainstorming",
                "duration_minutes": 60
            }
        )
        
        workshop_id = response.json()["data"]["id"]
        
        # 2. Create session
        response = await client.post(
            f"/api/v1/workshops/{workshop_id}/sessions",
            headers=auth_headers
        )
        
        session_code = response.json()["data"]["session_code"]
        
        # 3. Test WebSocket connection
        # This would require a WebSocket test client
        # Example with python-socketio test client
        
    @pytest.mark.asyncio
    async def test_export_flow(self, client, auth_headers):
        """Test export functionality"""
        
        # Assume we have a content_id from previous generation
        content_id = "test-content-id"
        
        # Request export
        response = await client.post(
            f"/api/v1/export/{content_id}",
            headers=auth_headers,
            json={
                "formats": ["pptx", "pdf"],
                "options": {
                    "include_notes": True
                }
            }
        )
        
        job_id = response.json()["data"]["job_id"]
        
        # Poll for completion
        max_attempts = 20
        for _ in range(max_attempts):
            response = await client.get(
                f"/api/v1/export/status/{job_id}",
                headers=auth_headers
            )
            
            status = response.json()["data"]["status"]
            if status == "completed":
                break
                
            await asyncio.sleep(1)
            
        # Get download URLs
        assert "results" in response.json()["data"]
        results = response.json()["data"]["results"]
        assert len(results) == 2
        assert results[0]["format"] in ["pptx", "pdf"]
```

### 14.3 Performance Testing

```python
# tests/test_performance.py
import pytest
import asyncio
import time
from locust import HttpUser, task, between

class VIALoadTest(HttpUser):
    """Load testing with Locust"""
    
    wait_time = between(1, 3)
    
    def on_start(self):
        """Login before testing"""
        response = self.client.post("/api/v1/auth/login", json={
            "email": "load_test@example.com",
            "password": "testpass123"
        })
        
        self.token = response.json()["data"]["access_token"]
        self.headers = {"Authorization": f"Bearer {self.token}"}
        
    @task(3)
    def generate_presentation(self):
        """Test presentation generation"""
        
        response = self.client.post(
            "/api/v1/generate/presentation",
            headers=self.headers,
            json={
                "prompt": "Create a presentation about AI",
                "settings": {"slide_count": 10}
            }
        )
        
        if response.status_code == 200:
            session_id = response.json()["data"]["session_id"]
            
            # Poll for completion
            for _ in range(30):
                status_response = self.client.get(
                    f"/api/v1/sessions/{session_id}/status",
                    headers=self.headers
                )
                
                if status_response.json()["data"]["status"] in ["completed", "failed"]:
                    break
                    
                time.sleep(2)
                
    @task(1)
    def list_projects(self):
        """Test project listing"""
        
        self.client.get(
            "/api/v1/projects",
            headers=self.headers
        )
        
    @task(2)
    def upload_file(self):
        """Test file upload"""
        
        files = {"file": ("test.txt", b"Test content" * 100, "text/plain")}
        
        self.client.post(
            "/api/v1/files/upload",
            headers=self.headers,
            files=files
        )

class TestPerformanceMetrics:
    """Performance benchmarks"""
    
    @pytest.mark.asyncio
    async def test_agent_processing_time(self):
        """Measure agent processing performance"""
        
        orchestrator = OrchestratorAgent(Mock())
        
        # Mock heavy processing
        input_data = {
            "type": "presentation",
            "content": "x" * 10000  # Large content
        }
        
        start_time = time.time()
        
        # Process multiple times
        tasks = []
        for _ in range(10):
            tasks.append(orchestrator.process(input_data, {}))
            
        await asyncio.gather(*tasks)
        
        elapsed = time.time() - start_time
        avg_time = elapsed / 10
        
        # Assert performance requirement
        assert avg_time < 5.0, f"Average processing time {avg_time}s exceeds 5s limit"
        
    @pytest.mark.asyncio
    async def test_database_query_performance(self):
        """Test database query performance"""
        
        # Test with connection pool
        async with get_db_pool() as pool:
            
            # Test project listing query
            start = time.time()
            
            for _ in range(100):
                await pool.fetch(
                    "SELECT * FROM projects WHERE user_id = $1 LIMIT 20",
                    "test-user-id"
                )
                
            elapsed = time.time() - start
            avg_query_time = (elapsed / 100) * 1000  # Convert to ms
            
            assert avg_query_time < 10, f"Query time {avg_query_time}ms exceeds 10ms limit"
            
    @pytest.mark.asyncio
    async def test_concurrent_generation_capacity(self):
        """Test system capacity for concurrent generations"""
        
        # Create multiple concurrent sessions
        sessions = []
        
        async def create_session():
            # Simulate session creation
            await asyncio.sleep(0.1)
            return {"id": "session-id", "status": "active"}
            
        # Test 50 concurrent sessions
        start = time.time()
        
        tasks = [create_session() for _ in range(50)]
        results = await asyncio.gather(*tasks)
        
        elapsed = time.time() - start
        
        assert len(results) == 50
        assert elapsed < 5.0, f"Creating 50 sessions took {elapsed}s"
```

### 14.4 Security Testing

```python
# tests/test_security.py
import pytest
from unittest.mock import patch
import jwt

class TestSecurityFeatures:
    """Security testing suite"""
    
    @pytest.mark.asyncio
    async def test_sql_injection_prevention(self, client):
        """Test SQL injection prevention"""
        
        # Attempt SQL injection in various endpoints
        injection_attempts = [
            "'; DROP TABLE users; --",
            "1 OR 1=1",
            "' UNION SELECT * FROM users --",
            "'; INSERT INTO users VALUES ('hacker', 'password'); --"
        ]
        
        for attempt in injection_attempts:
            # Try in search
            response = await client.get(
                f"/api/v1/projects?search={attempt}",
                headers=auth_headers
            )
            
            # Should return normal response, not error
            assert response.status_code in [200, 400]
            
            # Try in project name
            response = await client.post(
                "/api/v1/projects",
                headers=auth_headers,
                json={"name": attempt, "type": "presentation"}
            )
            
            # Should handle safely
            assert response.status_code in [201, 400]
            
    @pytest.mark.asyncio
    async def test_xss_prevention(self, client, auth_headers):
        """Test XSS prevention"""
        
        xss_payloads = [
            "<script>alert('XSS')</script>",
            "<img src=x onerror=alert('XSS')>",
            "javascript:alert('XSS')",
            "<iframe src='javascript:alert(1)'></iframe>"
        ]
        
        for payload in xss_payloads:
            # Try in content generation
            response = await client.post(
                "/api/v1/generate/presentation",
                headers=auth_headers,
                json={
                    "prompt": payload,
                    "title": payload
                }
            )
            
            # Check response doesn't contain unescaped payload
            response_text = response.text
            assert payload not in response_text
            assert "&lt;script&gt;" in response_text or response.status_code == 400
            
    @pytest.mark.asyncio
    async def test_api_key_encryption(self):
        """Test API key encryption/decryption"""
        
        from services.security import APIKeyManager
        
        manager = APIKeyManager("test-master-key-32-characters-long!!")
        
        # Test encryption
        original_key = "sk-test-key-1234567890"
        encrypted = manager.encrypt_key(original_key)
        
        # Encrypted should be different
        assert encrypted != original_key
        assert len(encrypted) > len(original_key)
        
        # Test decryption
        decrypted = manager.decrypt_key(encrypted)
        assert decrypted == original_key
        
    @pytest.mark.asyncio
    async def test_rate_limiting(self, client, auth_headers):
        """Test rate limiting functionality"""
        
        # Make many rapid requests
        responses = []
        
        for _ in range(15):
            response = await client.post(
                "/api/v1/generate/presentation",
                headers=auth_headers,
                json={"prompt": "Test"}
            )
            responses.append(response)
            
        # Should hit rate limit
        status_codes = [r.status_code for r in responses]
        assert 429 in status_codes  # Too Many Requests
        
        # Check rate limit headers
        limited_response = next(r for r in responses if r.status_code == 429)
        assert "X-RateLimit-Limit" in limited_response.headers
        assert "X-RateLimit-Remaining" in limited_response.headers
        assert "X-RateLimit-Reset" in limited_response.headers
        
    @pytest.mark.asyncio
    async def test_jwt_validation(self):
        """Test JWT token validation"""
        
        from services.auth import validate_token
        
        # Test valid token
        valid_token = jwt.encode(
            {"sub": "user123", "exp": datetime.utcnow() + timedelta(hours=1)},
            "secret-key",
            algorithm="HS256"
        )
        
        user = validate_token(valid_token)
        assert user["sub"] == "user123"
        
        # Test expired token
        expired_token = jwt.encode(
            {"sub": "user123", "exp": datetime.utcnow() - timedelta(hours=1)},
            "secret-key",
            algorithm="HS256"
        )
        
        with pytest.raises(jwt.ExpiredSignatureError):
            validate_token(expired_token)
            
        # Test invalid signature
        invalid_token = jwt.encode(
            {"sub": "user123"},
            "wrong-secret",
            algorithm="HS256"
        )
        
        with pytest.raises(jwt.InvalidSignatureError):
            validate_token(invalid_token)
            
    @pytest.mark.asyncio
    async def test_file_upload_security(self, client, auth_headers):
        """Test file upload security measures"""
        
        # Test file size limit
        large_file = {"file": ("large.bin", b"x" * (301 * 1024 * 1024), "application/octet-stream")}
        
        response = await client.post(
            "/api/v1/files/upload",
            headers=auth_headers,
            files=large_file
        )
        
        assert response.status_code == 413  # Payload Too Large
        
        # Test malicious file types
        malicious_files = [
            ("test.exe", b"MZ\x90\x00", "application/x-msdownload"),
            ("test.sh", b"#!/bin/bash\nrm -rf /", "application/x-sh"),
            ("test.bat", b"@echo off\ndel /f /s /q c:\\*.*", "application/x-bat")
        ]
        
        for filename, content, mime_type in malicious_files:
            response = await client.post(
                "/api/v1/files/upload",
                headers=auth_headers,
                files={"file": (filename, content, mime_type)}
            )
            
            assert response.status_code == 400
            assert "not allowed" in response.json()["error"]["message"]
```

---

## 15. Monitoring & Observability

### 15.1 Metrics Collection

```python
# monitoring/metrics.py
from prometheus_client import Counter, Histogram, Gauge, Info
import time
from functools import wraps

# Define metrics
http_requests_total = Counter(
    'http_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status']
)

http_request_duration_seconds = Histogram(
    'http_request_duration_seconds',
    'HTTP request duration',
    ['method', 'endpoint']
)

active_sessions = Gauge(
    'active_sessions',
    'Number of active generation sessions'
)

agent_processing_duration = Histogram(
    'agent_processing_duration_seconds',
    'Agent processing duration',
    ['agent_name'],
    buckets=[0.1, 0.5, 1, 2, 5, 10, 30, 60]
)

llm_api_calls = Counter(
    'llm_api_calls_total',
    'Total LLM API calls',
    ['provider', 'model', 'status']
)

llm_tokens_used = Counter(
    'llm_tokens_used_total',
    'Total tokens used',
    ['provider', 'model', 'token_type']
)

content_generation_total = Counter(
    'content_generation_total',
    'Total content generation requests',
    ['content_type', 'status']
)

workshop_participants = Gauge(
    'workshop_participants',
    'Current workshop participants',
    ['session_code']
)

database_connections = Gauge(
    'database_connections',
    'Database connection pool stats',
    ['database', 'state']
)

cache_operations = Counter(
    'cache_operations_total',
    'Cache operations',
    ['operation', 'result']
)

export_jobs = Counter(
    'export_jobs_total',
    'Export job metrics',
    ['format', 'status']
)

system_info = Info(
    'system_info',
    'System information'
)

# Decorators for automatic metric collection
def track_request_metrics(func):
    """Decorator to track HTTP request metrics"""
    
    @wraps(func)
    async def wrapper(*args, **kwargs):
        start_time = time.time()
        
        try:
            response = await func(*args, **kwargs)
            status = response.status_code
            
        except Exception as e:
            status = 500
            raise
            
        finally:
            # Extract request info
            request = kwargs.get('request') or args[0]
            method = request.method
            endpoint = request.url.path
            
            # Update metrics
            http_requests_total.labels(
                method=method,
                endpoint=endpoint,
                status=status
            ).inc()
            
            http_request_duration_seconds.labels(
                method=method,
                endpoint=endpoint
            ).observe(time.time() - start_time)
            
        return response
        
    return wrapper

def track_agent_metrics(agent_name: str):
    """Decorator to track agent processing metrics"""
    
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            start_time = time.time()
            
            try:
                result = await func(*args, **kwargs)
                
                # Track success
                agent_processing_duration.labels(
                    agent_name=agent_name
                ).observe(time.time() - start_time)
                
                return result
                
            except Exception as e:
                # Track failure
                agent_processing_duration.labels(
                    agent_name=f"{agent_name}_error"
                ).observe(time.time() - start_time)
                
                raise
                
        return wrapper
    return decorator

# Metrics collection service
class MetricsCollector:
    """Collect and expose system metrics"""
    
    def __init__(self, db_pool, redis_client):
        self.db = db_pool
        self.redis = redis_client
        
        # Set system info
        system_info.info({
            'version': '2.0.0',
            'environment': os.getenv('ENVIRONMENT', 'production'),
            'region': os.getenv('REGION', 'us-east-1')
        })
        
    async def collect_database_metrics(self):
        """Collect database connection metrics"""
        
        # PostgreSQL metrics
        pool_stats = await self.db.fetchrow(
            "SELECT count(*) as total, count(*) FILTER (WHERE state = 'active') as active FROM pg_stat_activity"
        )
        
        database_connections.labels(
            database='postgresql',
            state='total'
        ).set(pool_stats['total'])
        
        database_connections.labels(
            database='postgresql',
            state='active'
        ).set(pool_stats['active'])
        
    async def collect_redis_metrics(self):
        """Collect Redis metrics"""
        
        info = await self.redis.info()
        
        database_connections.labels(
            database='redis',
            state='connected_clients'
        ).set(info['connected_clients'])
        
        cache_operations.labels(
            operation='hit',
            result='success'
        ).inc(info.get('keyspace_hits', 0))
        
        cache_operations.labels(
            operation='miss',
            result='success'
        ).inc(info.get('keyspace_misses', 0))
        
    async def start_collection_loop(self):
        """Start metrics collection loop"""
        
        while True:
            try:
                await self.collect_database_metrics()
                await self.collect_redis_metrics()
                
            except Exception as e:
                logger.error(f"Metrics collection error: {e}")
                
            await asyncio.sleep(10)  # Collect every 10 seconds
```

### 15.2 Logging Configuration

```python
# monitoring/logging.py
import logging
import json
from pythonjsonlogger import jsonlogger
from logging.handlers import RotatingFileHandler
import traceback

# Configure structured logging
class CustomJsonFormatter(jsonlogger.JsonFormatter):
    """Custom JSON formatter with additional fields"""
    
    def add_fields(self, log_record, record, message_dict):
        super().add_fields(log_record, record, message_dict)
        
        # Add custom fields
        log_record['timestamp'] = datetime.utcnow().isoformat()
        log_record['service'] = 'via-backend'
        log_record['environment'] = os.getenv('ENVIRONMENT', 'production')
        log_record['version'] = os.getenv('APP_VERSION', '2.0.0')
        
        # Add request context if available
        if hasattr(record, 'request_id'):
            log_record['request_id'] = record.request_id
            
        if hasattr(record, 'user_id'):
            log_record['user_id'] = record.user_id
            
        if hasattr(record, 'session_id'):
            log_record['session_id'] = record.session_id
            
        # Add error details
        if record.exc_info:
            log_record['error_type'] = record.exc_info[0].__name__
            log_record['error_message'] = str(record.exc_info[1])
            log_record['stacktrace'] = traceback.format_exception(*record.exc_info)

def setup_logging():
    """Configure application logging"""
    
    # Create formatters
    json_formatter = CustomJsonFormatter()
    
    # Console handler
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(json_formatter)
    
    # File handler with rotation
    file_handler = RotatingFileHandler(
        'logs/via.log',
        maxBytes=100 * 1024 * 1024,  # 100MB
        backupCount=10
    )
    file_handler.setFormatter(json_formatter)
    
    # Configure root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(logging.INFO)
    root_logger.addHandler(console_handler)
    root_logger.addHandler(file_handler)
    
    # Configure specific loggers
    logging.getLogger('uvicorn.access').setLevel(logging.WARNING)
    logging.getLogger('sqlalchemy.engine').setLevel(logging.WARNING)
    
    # Agent activity logger
    agent_logger = logging.getLogger('agents')
    agent_handler = RotatingFileHandler(
        'logs/agents.log',
        maxBytes=50 * 1024 * 1024,
        backupCount=5
    )
    agent_handler.setFormatter(json_formatter)
    agent_logger.addHandler(agent_handler)
    agent_logger.setLevel(logging.DEBUG)
    
    # Security audit logger
    security_logger = logging.getLogger('security')
    security_handler = RotatingFileHandler(
        'logs/security.log',
        maxBytes=50 * 1024 * 1024,
        backupCount=20
    )
    security_handler.setFormatter(json_formatter)
    security_logger.addHandler(security_handler)
    security_logger.setLevel(logging.INFO)

# Context manager for request logging
class RequestLogger:
    """Add request context to all logs"""
    
    def __init__(self, request_id: str, user_id: str = None):
        self.request_id = request_id
        self.user_id = user_id
        self.logger = logging.getLogger()
        
    def __enter__(self):
        # Add to thread local
        self.token = contextvars.copy_context()
        return self
        
    def __exit__(self, exc_type, exc_val, exc_tb):
        if exc_type:
            self.logger.error(
                f"Request failed: {exc_type.__name__}",
                exc_info=(exc_type, exc_val, exc_tb),
                extra={
                    "request_id": self.request_id,
                    "user_id": self.user_id
                }
            )

# Logging middleware
async def logging_middleware(request: Request, call_next):
    """Add request ID to all logs"""
    
    request_id = request.headers.get('X-Request-ID', str(uuid.uuid4()))
    
    # Add to request state
    request.state.request_id = request_id
    
    # Create logger context
    with RequestLogger(request_id):
        start_time = time.time()
        
        try:
            response = await call_next(request)
            
            # Log successful request
            logger.info(
                "Request completed",
                extra={
                    "request_id": request_id,
                    "method": request.method,
                    "path": request.url.path,
                    "status_code": response.status_code,
                    "duration": time.time() - start_time
                }
            )
            
            # Add request ID to response
            response.headers["X-Request-ID"] = request_id
            
            return response
            
        except Exception as e:
            # Log failed request
            logger.error(
                "Request failed",
                exc_info=True,
                extra={
                    "request_id": request_id,
                    "method": request.method,
                    "path": request.url.path,
                    "duration": time.time() - start_time
                }
            )
            
            raise
```

### 15.3 Distributed Tracing

```python
# monitoring/tracing.py
from opentelemetry import trace
from opentelemetry.exporter.jaeger import JaegerExporter
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.instrumentation.httpx import HTTPXClientInstrumentor
from opentelemetry.instrumentation.sqlalchemy import SQLAlchemyInstrumentor
from opentelemetry.instrumentation.redis import RedisInstrumentor

def setup_tracing(app):
    """Configure distributed tracing"""
    
    # Set up tracer provider
    trace.set_tracer_provider(TracerProvider())
    tracer = trace.get_tracer(__name__)
    
    # Configure Jaeger exporter
    jaeger_exporter = JaegerExporter(
        agent_host_name=os.getenv('JAEGER_AGENT_HOST', 'localhost'),
        agent_port=int(os.getenv('JAEGER_AGENT_PORT', 6831)),
        service_name='via-backend'
    )
    
    # Add span processor
    span_processor = BatchSpanProcessor(jaeger_exporter)
    trace.get_tracer_provider().add_span_processor(span_processor)
    
    # Instrument libraries
    FastAPIInstrumentor.instrument_app(app)
    HTTPXClientInstrumentor().instrument()
    SQLAlchemyInstrumentor().instrument()
    RedisInstrumentor().instrument()
    
    return tracer

# Custom span decorators
def trace_method(name: str = None):
    """Decorator to add tracing to methods"""
    
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            tracer = trace.get_tracer(__name__)
            
            span_name = name or f"{func.__module__}.{func.__name__}"
            
            with tracer.start_as_current_span(span_name) as span:
                # Add span attributes
                span.set_attribute("function.name", func.__name__)
                span.set_attribute("function.module", func.__module__)
                
                # Add custom attributes from kwargs
                if 'user_id' in kwargs:
                    span.set_attribute("user.id", kwargs['user_id'])
                    
                if 'session_id' in kwargs:
                    span.set_attribute("session.id", kwargs['session_id'])
                    
                try:
                    result = await func(*args, **kwargs)
                    span.set_status(trace.Status(trace.StatusCode.OK))
                    return result
                    
                except Exception as e:
                    span.set_status(
                        trace.Status(
                            trace.StatusCode.ERROR,
                            str(e)
                        )
                    )
                    span.record_exception(e)
                    raise
                    
        return wrapper
    return decorator

# Agent tracing
class TracedAgent(BaseAgent):
    """Base agent with tracing capabilities"""
    
    @trace_method("agent.process")
    async def process(self, input_data: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
        """Process with tracing"""
        
        span = trace.get_current_span()
        span.set_attribute("agent.name", self.name)
        span.set_attribute("input.size", len(json.dumps(input_data)))
        
        result = await super().process(input_data, context)
        
        span.set_attribute("output.size", len(json.dumps(result)))
        
        return result
        
    @trace_method("agent.llm_call")
    async def call_llm(self, messages: List[Dict[str, str]], **kwargs) -> str:
        """LLM call with tracing"""
        
        span = trace.get_current_span()
        span.set_attribute("llm.message_count", len(messages))
        span.set_attribute("llm.provider", kwargs.get("provider", "unknown"))
        span.set_attribute("llm.model", kwargs.get("model", "unknown"))
        
        result = await super().call_llm(messages, **kwargs)
        
        span.set_attribute("llm.response_length", len(result))
        
        return result
```

### 15.4 Alerting Rules

```yaml
# monitoring/alerts.yml
groups:
  - name: via_application
    interval: 30s
    rules:
      # High error rate
      - alert: HighErrorRate
        expr: |
          (
            sum(rate(http_requests_total{status=~"5.."}[5m]))
            /
            sum(rate(http_requests_total[5m]))
          ) > 0.05
        for: 5m
        labels:
          severity: critical
          team: backend
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value | humanizePercentage }} for the last 5 minutes"
          
      # Agent processing latency
      - alert: SlowAgentProcessing
        expr: |
          histogram_quantile(0.95, 
            sum(rate(agent_processing_duration_seconds_bucket[5m])) by (agent_name, le)
          ) > 30
        for: 10m
        labels:
          severity: warning
          team: ai
        annotations:
          summary: "Slow agent processing detected"
          description: "Agent {{ $labels.agent_name }} p95 latency is {{ $value }}s"
          
      # LLM API failures
      - alert: LLMAPIFailures
        expr: |
          sum(rate(llm_api_calls_total{status="error"}[5m])) by (provider) > 0.1
        for: 5m
        labels:
          severity: critical
          team: ai
        annotations:
          summary: "LLM API failures detected"
          description: "Provider {{ $labels.provider }} has {{ $value }} errors/sec"
          
      # Database connection pool exhaustion
      - alert: DatabaseConnectionPoolExhaustion
        expr: |
          (
            database_connections{state="active"} 
            / 
            database_connections{state="total"}
          ) > 0.9
        for: 5m
        labels:
          severity: critical
          team: backend
        annotations:
          summary: "Database connection pool near exhaustion"
          description: "{{ $labels.database }} pool is {{ $value | humanizePercentage }} utilized"
          
      # High memory usage
      - alert: HighMemoryUsage
        expr: |
          (
            container_memory_usage_bytes{pod=~"via-.*"}
            /
            container_spec_memory_limit_bytes{pod=~"via-.*"}
          ) > 0.9
        for: 10m
        labels:
          severity: warning
          team: infrastructure
        annotations:
          summary: "High memory usage detected"
          description: "Pod {{ $labels.pod }} memory usage is {{ $value | humanizePercentage }}"
          
      # Export job failures
      - alert: ExportJobFailures
        expr: |
          sum(rate(export_jobs_total{status="failed"}[10m])) > 0.05
        for: 10m
        labels:
          severity: warning
          team: backend
        annotations:
          summary: "Export job failures detected"
          description: "{{ $value }} export failures per second"
          
      # Workshop service degradation
      - alert: WorkshopServiceDegradation
        expr: |
          sum(workshop_participants) > 1000
          AND
          histogram_quantile(0.95,
            sum(rate(http_request_duration_seconds_bucket{endpoint=~"/api/v1/workshops/.*"}[5m])) by (le)
          ) > 2
        for: 5m
        labels:
          severity: warning
          team: backend
        annotations:
          summary: "Workshop service degradation"
          description: "High latency with {{ $value }} participants"
          
      # Disk space warning
      - alert: DiskSpaceWarning
        expr: |
          (
            node_filesystem_avail_bytes{mountpoint="/"}
            /
            node_filesystem_size_bytes{mountpoint="/"}
          ) < 0.15
        for: 10m
        labels:
          severity: warning
          team: infrastructure
        annotations:
          summary: "Low disk space"
          description: "Only {{ $value | humanizePercentage }} disk space remaining"

  - name: via_sla
    interval: 1m
    rules:
      # API availability SLA
      - alert: APIAvailabilitySLA
        expr: |
          (
            1 - (
              sum(rate(http_requests_total{status=~"5.."}[5m]))
              /
              sum(rate(http_requests_total[5m]))
            )
          ) < 0.999
        for: 10m
        labels:
          severity: critical
          team: backend
          sla: true
        annotations:
          summary: "API availability below SLA"
          description: "Current availability: {{ $value | humanizePercentage }}"
          
      # Response time SLA
      - alert: ResponseTimeSLA
        expr: |
          histogram_quantile(0.95,
            sum(rate(http_request_duration_seconds_bucket[5m])) by (le)
          ) > 1
        for: 10m
        labels:
          severity: critical
          team: backend
          sla: true
        annotations:
          summary: "Response time above SLA"
          description: "p95 response time is {{ $value }}s (SLA: 1s)"
```

---

## 16. Development Guidelines

### 16.1 Code Standards

```python
# Development standards and practices

"""
VIA Code Standards

1. Python Style Guide
   - Follow PEP 8 with 88 character line limit (Black formatter)
   - Use type hints for all function signatures
   - Docstrings for all public functions and classes
   
2. Async Best Practices
   - Use async/await for all I/O operations
   - Avoid blocking operations in async functions
   - Use asyncio.gather() for concurrent operations
   
3. Error Handling
   - Use custom exceptions for domain errors
   - Always log errors with context
   - Return meaningful error messages to clients
   
4. Testing Requirements
   - Minimum 80% code coverage
   - Unit tests for all business logic
   - Integration tests for all API endpoints
   
5. Security Practices
   - Never log sensitive data (API keys, passwords)
   - Validate all user input
   - Use parameterized queries for database access
"""

# Example of proper code structure
from typing import Dict, Any, Optional, List
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

class ContentGenerationService:
    """
    Service for handling content generation requests.
    
    This service coordinates between the API layer and the agent system
    to process content generation requests.
    """
    
    def __init__(
        self,
        orchestrator: OrchestrationService,
        db_pool: asyncpg.Pool,
        cache: CacheManager
    ):
        """
        Initialize the content generation service.
        
        Args:
            orchestrator: Agent orchestration service
            db_pool: Database connection pool
            cache: Cache manager instance
        """
        self.orchestrator = orchestrator
        self.db = db_pool
        self.cache = cache
        
    async def generate_presentation(
        self,
        user_id: str,
        request: PresentationRequest
    ) -> PresentationResponse:
        """
        Generate a presentation based on user request.
        
        Args:
            user_id: ID of the requesting user
            request: Presentation generation request
            
        Returns:
            Generated presentation response
            
        Raises:
            ValidationError: If request validation fails
            GenerationError: If generation process fails
        """
        
        # Log request
        logger.info(
            "Generating presentation",
            extra={
                "user_id": user_id,
                "slide_count": request.slide_count,
                "has_files": len(request.files) > 0
            }
        )
        
        try:
            # Validate request
            await self._validate_request(request)
            
            # Check cache
            cache_key = self._get_cache_key(request)
            cached_result = await self.cache.get(cache_key)
            
            if cached_result:
                logger.info("Returning cached result", extra={"cache_key": cache_key})
                return PresentationResponse(**cached_result)
                
            # Generate content
            result = await self.orchestrator.generate_content(
                user_id=user_id,
                project_id=request.project_id,
                request=request
            )
            
            # Cache result
            await self.cache.set(cache_key, result.dict(), ttl=3600)
            
            # Log success
            logger.info(
                "Presentation generated successfully",
                extra={
                    "user_id": user_id,
                    "session_id": result.session_id,
                    "quality_score": result.quality_score
                }
            )
            
            return result
            
        except ValidationError as e:
            logger.warning(
                "Request validation failed",
                exc_info=True,
                extra={"user_id": user_id, "errors": e.errors()}
            )
            raise
            
        except Exception as e:
            logger.error(
                "Presentation generation failed",
                exc_info=True,
                extra={"user_id": user_id}
            )
            raise GenerationError(f"Generation failed: {str(e)}")
            
    async def _validate_request(self, request: PresentationRequest) -> None:
        """Validate generation request."""
        
        # Check file limits
        if len(request.files) > 50:
            raise ValidationError("Maximum 50 files allowed")
            
        # Check prompt length
        if len(request.prompt) > 100000:
            raise ValidationError("Prompt exceeds maximum length")
            
        # Validate slide count
        if request.slide_count < 1 or request.slide_count > 100:
            raise ValidationError("Slide count must be between 1 and 100")
```

### 16.2 Git Workflow

```yaml
# .github/workflows/ci.yml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'
          
      - name: Install dependencies
        run: |
          pip install black flake8 mypy
          
      - name: Run Black
        run: black --check .
        
      - name: Run Flake8
        run: flake8 .
        
      - name: Run MyPy
        run: mypy .

  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
          
      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
          
    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'
          
      - name: Install dependencies
        run: |
          pip install -r requirements.txt
          pip install pytest pytest-cov pytest-asyncio
          
      - name: Run tests
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost/test
          REDIS_URL: redis://localhost:6379
        run: |
          pytest --cov=. --cov-report=xml
          
      - name: Upload coverage
        uses: codecov/codecov-action@v3
        with:
          file: ./coverage.xml

  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          scan-ref: '.'
          
      - name: Run Bandit security linter
        run: |
          pip install bandit
          bandit -r . -ll

  build:
    needs: [lint, test, security]
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2
        
      - name: Login to DockerHub
        uses: docker/login-action@v2
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}
          
      - name: Build and push backend
        uses: docker/build-push-action@v4
        with:
          context: ./backend
          push: true
          tags: |
            via/backend:latest
            via/backend:${{ github.sha }}
            
      - name: Build and push frontend
        uses: docker/build-push-action@v4
        with:
          context: ./frontend
          push: true
          tags: |
            via/frontend:latest
            via/frontend:${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    
    steps:
      - name: Deploy to Kubernetes
        env:
          KUBE_CONFIG: ${{ secrets.KUBE_CONFIG }}
        run: |
          echo "$KUBE_CONFIG" | base64 -d > kubeconfig
          export KUBECONFIG=kubeconfig
          
          # Update image tags
          kubectl set image deployment/via-api api=via/backend:${{ github.sha }}
          kubectl set image deployment/via-frontend frontend=via/frontend:${{ github.sha }}
          
          # Wait for rollout
          kubectl rollout status deployment/via-api
          kubectl rollout status deployment/via-frontend
```

### 16.3 Development Environment

```yaml
# docker-compose.dev.yml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: via_dev
      POSTGRES_USER: via_user
      POSTGRES_PASSWORD: dev_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      
  neo4j:
    image: neo4j:5
    environment:
      NEO4J_AUTH: neo4j/dev_password
      NEO4J_dbms_memory_pagecache_size: 512M
      NEO4J_dbms_memory_heap_max__size: 512M
    ports:
      - "7474:7474"
      - "7687:7687"
    volumes:
      - neo4j_data:/data
      
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
      
  chromadb:
    image: chromadb/chroma:latest
    ports:
      - "8000:8000"
    environment:
      CHROMA_SERVER_AUTH_ENABLED: "false"
    volumes:
      - chroma_data:/chroma/chroma
      
  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - minio_data:/data
      
  api:
    build:
      context: ./backend
      dockerfile: Dockerfile.dev
    environment:
      DATABASE_URL: postgresql://via_user:dev_password@postgres/via_dev
      NEO4J_URL: bolt://neo4j:dev_password@neo4j:7687
      REDIS_URL: redis://redis:6379
      CHROMADB_URL: http://chromadb:8000
      S3_ENDPOINT: http://minio:9000
      S3_ACCESS_KEY: minioadmin
      S3_SECRET_KEY: minioadmin
      ENVIRONMENT: development
    ports:
      - "8080:8000"
    volumes:
      - ./backend:/app
    depends_on:
      - postgres
      - neo4j
      - redis
      - chromadb
      - minio
      
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    environment:
      VITE_API_URL: http://localhost:8080
    ports:
      - "3000:3000"
    volumes:
      - ./frontend:/app
      - /app/node_modules
      
  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
      
volumes:
  postgres_data:
  neo4j_data:
  redis_data:
  chroma_data:
  minio_data:
  ollama_data:
```

### 16.4 API Documentation

```python
# API documentation with OpenAPI/Swagger

from fastapi import FastAPI, File, UploadFile, Body
from typing import List, Optional
from pydantic import BaseModel, Field

app = FastAPI(
    title="Visual Intelligence Architect API",
    description="AI-powered strategic content generation platform",
    version="2.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

class PresentationRequest(BaseModel):
    """Request model for presentation generation"""
    
    project_id: str = Field(..., description="Project ID")
    title: str = Field(..., min_length=1, max_length=255, description="Presentation title")
    prompt: str = Field(..., max_length=100000, description="Generation prompt")
    files: List[str] = Field(default=[], description="List of file IDs to include")
    slide_count: int = Field(10, ge=1, le=100, description="Number of slides to generate")
    
    class Config:
        schema_extra = {
            "example": {
                "project_id": "123e4567-e89b-12d3-a456-426614174000",
                "title": "AI Strategy Presentation",
                "prompt": "Create a presentation about implementing AI in healthcare",
                "files": ["file-id-1", "file-id-2"],
                "slide_count": 15
            }
        }

@app.post(
    "/api/v1/generate/presentation",
    response_model=PresentationResponse,
    summary="Generate presentation",
    description="Generate a new presentation using AI agents",
    responses={
        200: {
            "description": "Generation started successfully",
            "content": {
                "application/json": {
                    "example": {
                        "session_id": "123e4567-e89b-12d3-a456-426614174000",
                        "status": "processing",
                        "estimated_time": 120
                    }
                }
            }
        },
        400: {"description": "Invalid request"},
        401: {"description": "Unauthorized"},
        429: {"description": "Rate limit exceeded"}
    }
)
async def generate_presentation(
    request: PresentationRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Generate a presentation with the following process:
    
    1. Validate request and check user permissions
    2. Create generation session
    3. Queue agent processing tasks
    4. Return session ID for status tracking
    
    The generation process involves multiple AI agents:
    - Document Analysis Agent: Extracts content from uploaded files
    - Strategic Intelligence Agent: Identifies key insights and patterns
    - Content Generation Agent: Creates presentation narrative
    - Visual Design Agent: Applies design and formatting
    - Quality Assurance Agent: Ensures zero placeholders and quality
    
    Use the session ID to track progress via the /sessions/{session_id}/status endpoint.
    """
    
    # Implementation
    pass

# Generate OpenAPI schema
openapi_schema = app.openapi()

# Add custom security schemes
openapi_schema["components"]["securitySchemes"] = {
    "bearerAuth": {
        "type": "http",
        "scheme": "bearer",
        "bearerFormat": "JWT"
    }
}

# Add webhook documentation
openapi_schema["webhooks"] = {
    "generationComplete": {
        "post": {
            "summary": "Generation complete webhook",
            "description": "Called when content generation is complete",
            "requestBody": {
                "content": {
                    "application/json": {
                        "schema": {
                            "$ref": "#/components/schemas/WebhookPayload"
                        }
                    }
                }
            }
        }
    }
}
```

---

## Conclusion

This comprehensive Technical Requirements Specification provides the complete blueprint for building the Visual Intelligence Architect (VIA) system. The architecture supports:

- **Scalability**: Microservices architecture with horizontal scaling
- **Flexibility**: Multi-LLM support with user-provided API keys
- **Performance**: Caching, async processing, and optimization strategies
- **Security**: Comprehensive security measures and compliance
- **Reliability**: Monitoring, alerting, and error handling
- **Maintainability**: Clear code standards and development practices

The system is designed to evolve with advancing AI capabilities while maintaining stability and performance for enterprise users.