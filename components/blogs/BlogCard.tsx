'use client';

import React, { useState } from 'react';
import styles from '@/app/blogs/BlogsPage.module.css';
import { BlogPost } from '@/utils/blogsData';
import { FiThumbsUp, FiChevronDown, FiChevronUp } from 'react-icons/fi';

interface BlogCardProps {
  blog: BlogPost;
  onLike: (id: string) => void;
}

export const BlogCard: React.FC<BlogCardProps> = ({ blog, onLike }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={styles.blogCard}
      onClick={() => setExpanded(!expanded)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          setExpanded(!expanded);
        }
      }}
    >
      <img src={blog.imageUrl} alt={blog.title} className={styles.blogImg} />
      <div className={styles.blogBody}>
        <div className={styles.badgeRow}>
          <span className={styles.categoryBadge}>{blog.category}</span>
          <span className={styles.authorBadge}>By {blog.authorName}</span>
        </div>

        <h3 className={styles.blogTitle}>{blog.title}</h3>
        <p className={styles.blogExcerpt}>{blog.excerpt}</p>

        <button
          type="button"
          className={styles.expandBtn}
          onClick={(e) => {
            e.stopPropagation();
            setExpanded(!expanded);
          }}
          aria-label={expanded ? 'Collapse article' : 'Read full article'}
        >
          <span>{expanded ? 'Collapse Article' : 'Read Full Article'}</span>
          {expanded ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
        </button>

        {expanded && (
          <div className={styles.fullContent}>
            <p>{blog.content}</p>
          </div>
        )}

        <div className={styles.blogFooter}>
          <span>{blog.publishDate} • {blog.readTime}</span>
          <button
            type="button"
            className={styles.likeBtn}
            onClick={(e) => {
              e.stopPropagation();
              onLike(blog.id);
            }}
            aria-label={`Like article, current likes ${blog.likes}`}
          >
            <FiThumbsUp size={14} /> {blog.likes}
          </button>
        </div>
      </div>
    </div>
  );
};
