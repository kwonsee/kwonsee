from abc import ABC, abstractmethod
from pathlib import Path

from backend.spokes.workspace.titanic.domain.entities.processing_model import ModelScore
from backend.spokes.workspace.titanic.domain.strategies.learning_strategy import (
    LearningStrategy,
)


class TitanicService(ABC):
    
    @abstractmethod
    def encode_row(row: dict[str, str]) -> dict[str, int]:
         ...
         
         
    @abstractmethod 
    def modeling(self, strategy: LearningStrategy) -> None:
        ...
    
    
    @abstractmethod
    def learning(self, strategy: LearningStrategy | None = None) -> dict[str, float]:
        ... 
         
         
    @abstractmethod   
    def get_model_scores(self) -> list[ModelScore]:
        ...  
          
             
    @abstractmethod      
    def postprocessing(self, strategy: LearningStrategy | None = None) -> list[int]:
        ...         
           
                 
    @abstractmethod          
    def submit(self, output_path: str | Path | None = None) -> list[dict[str, int]]:
           ...
           
                     
    @abstractmethod
    def _require_preprocessed(self) -> None:
        ...