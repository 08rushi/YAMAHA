'use client';

import React from 'react';
import styles from '@/app/blogs/BlogsPage.module.css';
import { BlogPost } from '@/utils/dataStore';
import { FiThumbsUp } from 'react-icons/fi';

interface BlogCardProps {
  blog: BlogPost;
  onLike: (id: string) => void;
}

export const BlogCard: React.FC<BlogCardProps> = ({ blog, onLike }) => {
  return (
    <div className={styles.blogCard}>
      <img src={blog.imageUrl} alt={blog.title} className={styles.blogImg} />
      <div className={styles.blogBody}>
        <div className={styles.badgeRow}>
          <span className={styles.categoryBadge}>{blog.category}</span>
          <span className={styles.authorBadge}>By {blog.authorName}</span>
        </div>

        <h3 className={styles.blogTitle}>{blog.title}</h3>
        <p className={styles.blogExcerpt}>{blog.excerpt}</p>

        <div className={styles.blogFooter}>
          <span>{blog.publishDate} • {blog.readTime}</span>
          <button className={styles.likeBtn} onClick={() => onLike(blog.id)}>
            <FiThumbsUp size={14} /> {blog.likes}
          </button>
        </div>
      </div>
    </div>
  );
};
