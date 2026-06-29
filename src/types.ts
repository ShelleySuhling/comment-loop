export interface CommentSource {
  file: string;
  line: number;
  column: number | null;
}

export interface CommentDom {
  selector: string;
  tag: string;
  text: string;
}

export interface Comment {
  id: string;
  text: string;
  status: "open" | "resolved";
  createdAt: string;
  route: string;
  source: CommentSource | null;
  dom: CommentDom;
  resolution: string | null;
}
